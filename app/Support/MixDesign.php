<?php

namespace App\Support;

use App\Models\Production;

/**
 * Single source of truth for mix-design analysis, mirroring the
 * ProductionCosting ↔ computeLadder convention: the frontend
 * computeMixAnalysis() must reproduce every number returned here exactly.
 */
class MixDesign
{
    /** Display order for constituent roles in the proportions report. */
    public const ROLE_ORDER = ['cement', 'water', 'fine_aggregate', 'coarse_aggregate', 'admixture', 'other'];

    public const ROLE_LABELS = [
        'cement' => 'Cement',
        'water' => 'Water',
        'fine_aggregate' => 'Fine Aggregate',
        'coarse_aggregate' => 'Coarse Aggregate',
        'admixture' => 'Admixture',
        'other' => 'Other',
    ];

    /**
     * Full mix analysis: constituents with derived proportions, total mass,
     * computed water/cement ratio and spec-compliance warnings.
     *
     * @param  array<string, mixed>|null  $breakdown  Pre-computed ProductionCosting::breakdown()
     * @return array<string, mixed>
     */
    public static function analysis(Production $mix, ?array $breakdown = null): array
    {
        $breakdown ??= ProductionCosting::breakdown($mix);
        $constituents = self::constituents($breakdown);

        return [
            'constituents' => $constituents,
            'total_mass_kg' => self::totalMassKg($constituents),
            'computed_wc_ratio' => self::computedWcRatio($constituents),
            'warnings' => self::warnings($mix, $constituents, $breakdown),
        ];
    }

    /**
     * Material lines with their derived proportion of the total entered
     * quantity (qty ÷ Σ material qty × 100), ordered by role then line order.
     *
     * @param  array<string, mixed>  $breakdown
     * @return array<int, array<string, mixed>>
     */
    public static function constituents(array $breakdown): array
    {
        $materials = array_values(array_filter(
            $breakdown['lines'] ?? [],
            fn (array $line): bool => ($line['resource_type'] ?? null) === 'material',
        ));

        $total = array_sum(array_column($materials, 'quantity_per_unit'));

        foreach ($materials as &$line) {
            $quantity = (float) $line['quantity_per_unit'];

            $line['pct'] = $total > 0 ? round($quantity / $total * 100, 2) : 0.0;
            $line['role'] = $line['constituent_role'] ?? null;
            $line['role_label'] = self::ROLE_LABELS[$line['role']] ?? self::ROLE_LABELS['other'];
        }
        unset($line);

        usort($materials, function (array $a, array $b): int {
            $role = array_search($a['role'], self::ROLE_ORDER, true) <=> array_search($b['role'], self::ROLE_ORDER, true);

            return $role !== 0 ? $role : (($a['id'] ?? 0) <=> ($b['id'] ?? 0));
        });

        return $materials;
    }

    /**
     * Sum of constituent quantities carried in kilograms (or tonnes, which
     * is converted). Drives the mass/density balance warning.
     *
     * @param  array<int, array<string, mixed>>  $constituents
     */
    public static function totalMassKg(array $constituents): float
    {
        $mass = 0.0;

        foreach ($constituents as $line) {
            $uom = (string) ($line['uom'] ?? '');
            $quantity = (float) ($line['quantity_per_unit'] ?? 0);

            if ($uom === 'kg') {
                $mass += $quantity;
            } elseif ($uom === 'Tonne') {
                $mass += $quantity * 1000;
            }
        }

        return round($mass, 2);
    }

    /**
     * Water ÷ cement, taken from the water and cement constituent roles.
     *
     * @param  array<int, array<string, mixed>>  $constituents
     */
    public static function computedWcRatio(array $constituents): ?float
    {
        $water = null;
        $cement = null;

        foreach ($constituents as $line) {
            if ($line['role'] === 'water' && $water === null) {
                $water = (float) $line['quantity_per_unit'];
            }

            if ($line['role'] === 'cement' && $cement === null) {
                $cement = (float) $line['quantity_per_unit'];
            }
        }

        if ($water === null || $cement === null || $cement <= 0) {
            return null;
        }

        return round($water / $cement, 3);
    }

    /**
     * Per-constituent quantities for a required volume of concrete.
     *
     * @param  array<int, array<string, mixed>>  $constituents
     * @return array<int, array<string, mixed>>
     */
    public static function batchQuantities(array $constituents, float $volume): array
    {
        return array_map(fn (array $line): array => $line + [
            'batch_quantity' => round((float) $line['quantity_per_unit'] * $volume, 3),
        ], $constituents);
    }

    /**
     * Whole batches required to produce the volume, based on the design
     * batch volume. Null when no batch volume is set.
     *
     * @param  array<int, array<string, mixed>>  $constituents
     */
    public static function batchCount(Production $mix, float $volume, array $constituents = []): ?int
    {
        $batchVolume = $mix->batch_volume !== null ? (float) $mix->batch_volume : null;

        if ($batchVolume === null || $batchVolume <= 0 || $volume <= 0) {
            return null;
        }

        return (int) ceil($volume / $batchVolume);
    }

    /**
     * Spec-compliance warnings. Each entry is {code, message}; an empty
     * array means the mix design passes every check.
     *
     * @param  array<int, array<string, mixed>>  $constituents
     * @param  array<string, mixed>  $breakdown
     * @return array<int, array{code: string, message: string}>
     */
    public static function warnings(Production $mix, array $constituents, array $breakdown): array
    {
        $warnings = [];

        if ($constituents === []) {
            $warnings[] = [
                'code' => 'no_materials',
                'message' => 'No material constituents have been added yet.',
            ];
        }

        if ((float) $mix->quantity <= 0) {
            $warnings[] = [
                'code' => 'zero_quantity',
                'message' => 'Batch quantity is zero, so proportions cannot be scaled.',
            ];
        }

        if ($mix->uom === 'm³') {
            $density = $mix->density_kg_m3 !== null ? (float) $mix->density_kg_m3 : null;
            $mass = self::totalMassKg($constituents);

            if ($density !== null && $density > 0 && $mass > 0) {
                $deviation = abs($mass - $density) / $density * 100;

                if ($deviation > 3) {
                    $warnings[] = [
                        'code' => 'mass_density_mismatch',
                        'message' => sprintf(
                            'Constituent mass %.0f kg deviates %.1f%% from the specified density %.0f kg/m³ (tolerance ±3%%).',
                            $mass,
                            $deviation,
                            $density,
                        ),
                    ];
                }
            }
        }

        $computedWc = self::computedWcRatio($constituents);
        $maxWc = $mix->max_wc_ratio !== null ? (float) $mix->max_wc_ratio : null;

        if ($computedWc !== null && $maxWc !== null && $computedWc > $maxWc) {
            $warnings[] = [
                'code' => 'wc_over_max',
                'message' => sprintf(
                    'Computed water/cement ratio %.3f exceeds the specified maximum of %.3f.',
                    $computedWc,
                    $maxWc,
                ),
            ];
        }

        $gradeStrength = self::gradeStrength($mix->grade);

        if ($gradeStrength !== null && $mix->target_strength_mpa !== null && (float) $mix->target_strength_mpa < $gradeStrength) {
            $warnings[] = [
                'code' => 'strength_below_grade',
                'message' => sprintf(
                    'Target strength %.1f MPa is below the %s requirement of %.0f MPa.',
                    (float) $mix->target_strength_mpa,
                    $mix->grade,
                    $gradeStrength,
                ),
            ];
        }

        $specIncomplete = $mix->grade !== null
            && ($mix->target_strength_mpa === null || $mix->wc_ratio === null);

        if ($specIncomplete) {
            $warnings[] = [
                'code' => 'spec_incomplete',
                'message' => 'Grade is set but target strength or design water/cement ratio is missing.',
            ];
        }

        return $warnings;
    }

    /**
     * Cube strength implied by a grade designation such as "C30/37" → 30.
     * Returns null when the grade carries no parsable strength.
     */
    public static function gradeStrength(?string $grade): ?float
    {
        if ($grade === null || ! preg_match('/(\d+(?:\.\d+)?)/', $grade, $matches)) {
            return null;
        }

        return (float) $matches[1];
    }
}
