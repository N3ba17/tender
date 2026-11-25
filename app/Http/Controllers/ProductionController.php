<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreProductionRequest;
use App\Http\Requests\UpdateProductionRequest;
use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\Production;
use App\Support\CodeGenerator;
use App\Support\MixDesign;
use App\Support\ProductionCosting;
use App\Support\ResourceRates;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProductionController extends Controller
{
    /**
     * Display a listing of saved production items, optionally filtered to
     * one type (?type=mix_design|product) for the register view.
     */
    public function index(Request $request): Response
    {
        $type = $request->query('type');
        $activeType = in_array($type, Production::TYPES, true) ? $type : 'all';

        $query = Production::with(['resources', 'approver'])->orderBy('name');

        if ($activeType !== 'all') {
            $query->where('type', $activeType);
        }

        $productions = $query
            ->get()
            ->map(fn (Production $production): array => $this->serialize($production));

        return Inertia::render('productions', [
            'productions' => $productions,
            'type' => $activeType,
            'materials' => $this->masterPickers('material'),
            'labor' => $this->masterPickers('labor'),
            'equipment' => $this->masterPickers('equipment'),
            'subProductions' => $this->masterPickers('production'),
        ]);
    }

    /**
     * Display the build-up editor for a single production item.
     */
    public function show(Production $production): Response
    {
        $production->load(['resources', 'approver']);

        return Inertia::render('productions/show', [
            'production' => $this->serialize($production),
            'materials' => $this->masterPickers('material'),
            'labor' => $this->masterPickers('labor'),
            'equipment' => $this->masterPickers('equipment'),
            'subProductions' => $this->subProductionPickers($production),
        ]);
    }

    /**
     * Store a newly created production with its resource basket.
     */
    public function store(StoreProductionRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $snapshots = $this->buildSnapshots($validated['resources'] ?? []);
        unset($validated['resources']);

        $type = $validated['type'] ?? 'product';
        $this->resolveCementBrand($validated);

        $production = Production::create([
            ...$validated,
            'type' => $type,
            'code' => CodeGenerator::next($type === 'mix_design' ? 'MIX' : 'PRD', new Production),
        ]);

        $production->resources()->createMany($snapshots);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Production \"{$production->name}\" created."]);

        return to_route('productions.show', $production);
    }

    /**
     * Update the production details and replace its resource basket.
     */
    public function update(UpdateProductionRequest $request, Production $production): RedirectResponse
    {
        $validated = $request->validated();
        $snapshots = $this->buildSnapshots($validated['resources'] ?? [], $production->id);
        unset($validated['resources']);

        $this->resolveCementBrand($validated);

        $production->update($validated);
        $production->resources()->delete();
        $production->resources()->createMany($snapshots);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Production \"{$production->name}\" updated."]);

        return to_route('productions.show', $production);
    }

    /**
     * Stamp the designation on a mix design: records who approved it and when.
     * Approval is a one-click action — there is no review workflow yet.
     */
    public function approve(Request $request, Production $production): RedirectResponse
    {
        if (! $production->isMixDesign()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Only mix designs can be designated.']);

            return to_route('productions.show', $production);
        }

        if ($production->approved_at !== null) {
            Inertia::flash('toast', ['type' => 'info', 'message' => "Mix design \"{$production->code}\" is already designated."]);

            return to_route('productions.show', $production);
        }

        $production->update([
            'approved_by' => $request->user()?->id,
            'approved_at' => now(),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Mix design \"{$production->code}\" designated."]);

        return to_route('productions.show', $production);
    }

    /**
     * Remove the production item.
     */
    public function destroy(Production $production): RedirectResponse
    {
        $production->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Production \"{$production->name}\" removed."]);

        return to_route('productions.index');
    }

    /**
     * Snapshot every requested resource's latest master rate before anything
     * is written, throwing a validation error if any resource is unavailable
     * or would create a circular reference.
     *
     * @param  array<int, array<string, mixed>>  $resources
     * @param  int|null  $currentProductionId  Set when updating to check for cycles
     * @return array<int, array<string, mixed>>
     */
    private function buildSnapshots(array $resources, ?int $currentProductionId = null): array
    {
        $snapshots = [];

        foreach ($resources as $entry) {
            $type = $entry['resource_type'];
            $resourceId = (int) $entry['resource_id'];

            if ($type === 'production') {
                if ($currentProductionId !== null && $resourceId === $currentProductionId) {
                    throw ValidationException::withMessages([
                        'resources' => 'A production cannot reference itself.',
                    ]);
                }

                if ($currentProductionId !== null && $this->wouldCreateCycle($resourceId, $currentProductionId)) {
                    throw ValidationException::withMessages([
                        'resources' => 'Adding this production would create a circular reference.',
                    ]);
                }
            }

            $snapshot = ResourceRates::snapshot($type, $resourceId);

            if ($snapshot === null || $snapshot['rate'] === null) {
                throw ValidationException::withMessages([
                    'resources' => "The selected {$type} resource is no longer available or has no rate.",
                ]);
            }

            $snapshots[] = [
                'resource_type' => $type,
                'resource_id' => $resourceId,
                'code' => $snapshot['code'],
                'name' => $snapshot['name'],
                'uom' => $snapshot['uom'],
                'quantity_per_unit' => $entry['quantity_per_unit'],
                'utilization_factor' => $type === 'labor' ? ($entry['utilization_factor'] ?? 1) : null,
                'no_of_labor' => $type === 'labor' ? (int) ($entry['no_of_labor'] ?? 1) : null,
                'rate' => $snapshot['rate'],
                'waste_pct' => $entry['waste_pct'] ?? 0,
                'constituent_role' => $type === 'material' ? ($entry['constituent_role'] ?? null) : null,
                'sort_order' => count($snapshots),
            ];
        }

        return $snapshots;
    }

    /**
     * Check if adding childId as a resource of parentId would create a cycle.
     * Walks up the child's dependency chain to see if parentId appears.
     */
    private function wouldCreateCycle(int $childId, int $parentId): bool
    {
        $visited = [$childId];
        $queue = [$childId];

        while ($queue !== []) {
            $currentId = array_shift($queue);
            $production = Production::withTrashed()->with('resources')->find($currentId);

            if (! $production) {
                continue;
            }

            foreach ($production->resources as $resource) {
                if ($resource->resource_type !== 'production' || $resource->resource_id === null) {
                    continue;
                }

                $refId = (int) $resource->resource_id;

                if ($refId === $parentId) {
                    return true;
                }

                if (! in_array($refId, $visited, true)) {
                    $visited[] = $refId;
                    $queue[] = $refId;
                }
            }
        }

        return false;
    }

    /**
     * Lightweight picker rows for the basket UI.
     *
     * @return array<int, array<string, mixed>>
     */
    private function masterPickers(string $type): array
    {
        return match ($type) {
            'material' => Material::active()
                ->orderBy('name')
                ->get()
                ->map(fn (Material $item): array => [
                    'id' => $item->id,
                    'code' => $item->code,
                    'name' => $item->name,
                    'uom' => $item->uom,
                    'rate' => $item->current_price !== null ? (float) $item->current_price : null,
                ])
                ->values()
                ->all(),
            'labor' => Labor::active()
                ->orderBy('name')
                ->get()
                ->map(fn (Labor $item): array => [
                    'id' => $item->id,
                    'code' => $item->code,
                    'name' => $item->name,
                    'uom' => $item->uom,
                    'rate' => $item->current_rate !== null ? (float) $item->current_rate : null,
                ])
                ->values()
                ->all(),
            'equipment' => Equipment::active()
                ->orderBy('name')
                ->get()
                ->map(fn (Equipment $item): array => [
                    'id' => $item->id,
                    'code' => $item->code,
                    'name' => $item->name,
                    'uom' => $item->uom,
                    'rate' => ResourceRates::snapshot('equipment', $item->id)['rate'] ?? null,
                ])
                ->values()
                ->all(),
            'production' => Production::with('resources')
                ->orderBy('name')
                ->get()
                ->map(fn (Production $item): array => [
                    'id' => $item->id,
                    'code' => $item->code,
                    'type' => $item->type,
                    'name' => $item->name,
                    'uom' => $item->uom,
                    'rate' => ProductionCosting::breakdown($item)['unit_rate'],
                ])
                ->values()
                ->all(),
            default => [],
        };
    }

    /**
     * Production picker for the show page: excludes the current production
     * and any of its descendants to prevent cycles.
     *
     * @return array<int, array<string, mixed>>
     */
    private function subProductionPickers(Production $current): array
    {
        $descendantIds = $this->descendantIds($current->id);

        return Production::with('resources')
            ->orderBy('name')
            ->get()
            ->filter(fn (Production $item): bool => $item->id !== $current->id && ! in_array($item->id, $descendantIds, true))
            ->map(fn (Production $item): array => [
                'id' => $item->id,
                'code' => $item->code,
                'type' => $item->type,
                'name' => $item->name,
                'uom' => $item->uom,
                'rate' => ProductionCosting::breakdown($item)['unit_rate'],
            ])
            ->values()
            ->all();
    }

    /**
     * Get all descendant production IDs reachable from this production via
     * production-type resource lines.
     *
     * @return array<int>
     */
    private function descendantIds(int $productionId): array
    {
        $descendants = [];
        $queue = [$productionId];

        while ($queue !== []) {
            $currentId = array_shift($queue);
            $production = Production::withTrashed()->with('resources')->find($currentId);

            if (! $production) {
                continue;
            }

            foreach ($production->resources as $resource) {
                if ($resource->resource_type === 'production' && $resource->resource_id !== null) {
                    $childId = (int) $resource->resource_id;

                    if (! in_array($childId, $descendants, true)) {
                        $descendants[] = $childId;
                        $queue[] = $childId;
                    }
                }
            }
        }

        return $descendants;
    }

    /**
     * Snapshot the cement brand's material name so the register keeps its
     * label even if the material is later deleted (same convention as the
     * code/name snapshots on production_resources).
     *
     * @param  array<string, mixed>  $validated
     */
    private function resolveCementBrand(array &$validated): void
    {
        $materialId = $validated['cement_brand_material_id'] ?? null;

        $validated['cement_brand'] = $materialId !== null
            ? Material::withTrashed()->find($materialId)?->name
            : null;
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(Production $production): array
    {
        $breakdown = ProductionCosting::breakdown($production);

        return [
            'id' => $production->id,
            'code' => $production->code,
            'type' => $production->type,
            'name' => $production->name,
            'description' => $production->description,
            'uom' => $production->uom,
            'status' => $production->status,
            'firm_name' => $production->firm_name,
            'grade' => $production->grade,
            'cement_type' => $production->cement_type,
            'cement_brand_material_id' => $production->cement_brand_material_id !== null ? (int) $production->cement_brand_material_id : null,
            'cement_brand' => $production->cement_brand,
            'trial_no' => $production->trial_no !== null ? (int) $production->trial_no : null,
            'designation_year' => $production->designation_year !== null ? (int) $production->designation_year : null,
            'approved_by' => $production->approved_by !== null ? (int) $production->approved_by : null,
            'approved_by_name' => $production->approver?->name,
            'approved_at' => $production->approved_at?->toDateString(),
            'target_strength_mpa' => $production->target_strength_mpa !== null ? (float) $production->target_strength_mpa : null,
            'slump_mm' => $production->slump_mm !== null ? (float) $production->slump_mm : null,
            'wc_ratio' => $production->wc_ratio !== null ? (float) $production->wc_ratio : null,
            'max_wc_ratio' => $production->max_wc_ratio !== null ? (float) $production->max_wc_ratio : null,
            'density_kg_m3' => $production->density_kg_m3 !== null ? (float) $production->density_kg_m3 : null,
            'batch_volume' => $production->batch_volume !== null ? (float) $production->batch_volume : null,
            'created_at' => $production->created_at?->toDateString(),
            'updated_at' => $production->updated_at?->toDateString(),
            'mix' => $production->isMixDesign() ? MixDesign::analysis($production, $breakdown) : null,
            ...$breakdown,
        ];
    }
}
