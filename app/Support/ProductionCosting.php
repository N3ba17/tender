<?php

namespace App\Support;

use App\Models\Production;
use App\Models\ProductionResource;
use InvalidArgumentException;

class ProductionCosting
{
    /**
     * Compute the full cost ladder for a production.
     *
     * The subtotal (Σ line costs) is a batch total. Sub-production lines
     * are already per-unit rates (the child's own unit rate), so they are
     * exempt from the division; everything else is divided by quantity:
     *
     *   unit_rate = (subtotal − sub-production group) ÷ quantity + sub-production group
     *
     * Job overhead → company overhead → contingency → profit then compound
     * on that per-unit base. margin = all of those additions ÷ unit_rate,
     * unit_cost = unit_rate + margin (the per-unit selling price) and
     * total_cost = unit_cost × quantity.
     *
     * Also returns `groups`: the direct cost summed per resource type
     * (material, labor, equipment, production), mirrored by computeLadder().
     *
     * Production-type resources resolve their rate live from the child
     * production's cost ladder, with cycle detection to prevent infinite
     * recursion.
     *
     * @param  array<int, int>  $visited  Production IDs already in the call stack
     * @return array<string, mixed>
     */
    public static function breakdown(Production $production, array &$visited = []): array
    {
        $productionId = $production->getKey();

        if (in_array($productionId, $visited, true)) {
            throw new InvalidArgumentException(
                "Circular production reference detected: production {$productionId} appears in its own dependency chain."
            );
        }

        $visited[] = $productionId;

        $lines = $production->resources
            ->map(fn (ProductionResource $resource): array => self::resolveLine($resource, $visited))
            ->values()
            ->all();

        $lines = array_map(
            fn (array $line): array => $line + [
                'rate_stale' => $line['latest_rate'] !== null
                    && $line['stored_rate'] !== null
                    && abs($line['latest_rate'] - $line['stored_rate']) > 0.001,
            ],
            $lines,
        );

        $directCost = round(array_sum(array_column($lines, 'line_cost_per_unit')), 2);

        $groups = array_fill_keys(ProductionResource::TYPES, 0.0);

        foreach ($lines as $line) {
            $type = (string) $line['resource_type'];
            $groups[$type] = round(($groups[$type] ?? 0) + (float) $line['line_cost_per_unit'], 2);
        }

        $quantity = (float) $production->quantity;
        $subGroup = $groups['production'] ?? 0.0;
        $others = round($directCost - $subGroup, 2);
        $directPerUnit = ($quantity > 0 ? $others / $quantity : $others) + $subGroup;

        $jobOverhead = round($directPerUnit * ((float) $production->job_overhead_pct / 100), 2);
        $afterJob = $directPerUnit + $jobOverhead;

        $companyOverhead = round($afterJob * ((float) $production->company_overhead_pct / 100), 2);
        $afterCompany = $afterJob + $companyOverhead;

        $contingency = round($afterCompany * ((float) $production->contingency_pct / 100), 2);
        $afterContingency = $afterCompany + $contingency;

        $profit = round($afterContingency * ((float) $production->profit_pct / 100), 2);

        $unitRate = round($directPerUnit, 2);
        $marginAmount = round($jobOverhead + $companyOverhead + $contingency + $profit, 2);
        $unitCost = round($unitRate + $marginAmount, 2);

        return [
            'lines' => $lines,
            'groups' => $groups,
            'direct_cost' => $directCost,
            'direct_cost_per_unit' => $unitRate,
            'job_overhead_pct' => (float) $production->job_overhead_pct,
            'job_overhead_amount' => $jobOverhead,
            'company_overhead_pct' => (float) $production->company_overhead_pct,
            'company_overhead_amount' => $companyOverhead,
            'contingency_pct' => (float) $production->contingency_pct,
            'contingency_amount' => $contingency,
            'profit_pct' => (float) $production->profit_pct,
            'profit_amount' => $profit,
            'margin_amount' => $marginAmount,
            'margin_pct' => $unitRate > 0 ? round($marginAmount / $unitRate * 100, 2) : 0.0,
            'unit_rate' => $unitRate,
            'unit_cost' => $unitCost,
            'quantity' => $quantity,
            'total_cost' => round(($directPerUnit + $marginAmount) * $quantity, 2),
        ];
    }

    /**
     * Resolve a single resource line, computing live rates for ALL resource
     * types. The stored rate in production_resources is display-only; cost
     * is always computed from the current master data.
     *
     * @param  array<int, int>  $visited
     * @return array<string, mixed>
     */
    private static function resolveLine(ProductionResource $resource, array &$visited): array
    {
        $storedRate = (float) $resource->rate;

        $liveRate = match ($resource->resource_type) {
            'production' => $resource->resource_id !== null
                ? self::resolveProductionRate($resource->resource_id, $visited)
                : null,
            default => $resource->resource_id !== null
                ? (ResourceRates::snapshot($resource->resource_type, $resource->resource_id)['rate'] ?? null)
                : null,
        };

        $effectiveRate = $liveRate ?? $storedRate;

        $lineCost = $resource->resource_type === 'labor'
            ? round(
                (float) ($resource->no_of_labor ?? 1)
                    * (float) $resource->quantity_per_unit
                    * (float) ($resource->utilization_factor ?? 1)
                    * $effectiveRate,
                2,
            )
            : round((float) $resource->quantity_per_unit * $effectiveRate * (1 + ((float) ($resource->waste_pct ?? 0) / 100)), 2);

        return [
            'id' => $resource->id,
            'resource_type' => $resource->resource_type,
            'resource_id' => $resource->resource_id,
            'code' => $resource->code,
            'name' => $resource->name,
            'uom' => $resource->uom,
            'quantity_per_unit' => (float) $resource->quantity_per_unit,
            'utilization_factor' => $resource->utilization_factor !== null ? (float) $resource->utilization_factor : null,
            'no_of_labor' => $resource->no_of_labor !== null ? (int) $resource->no_of_labor : null,
            'rate' => $effectiveRate,
            'stored_rate' => $storedRate,
            'waste_pct' => (float) ($resource->waste_pct ?? 0),
            'constituent_role' => $resource->resource_type === 'material' ? $resource->constituent_role : null,
            'line_cost_per_unit' => $lineCost,
            'latest_rate' => $liveRate,
        ];
    }

    /**
     * Recursively resolve a child production's unit_rate for live cost
     * computation.
     */
    private static function resolveProductionRate(int $productionId, array &$visited): ?float
    {
        $child = Production::withTrashed()->with('resources')->find($productionId);

        if (! $child) {
            return null;
        }

        $breakdown = self::breakdown($child, $visited);

        return $breakdown['unit_rate'];
    }
}
