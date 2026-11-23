<?php

namespace App\Support;

use App\Models\Equipment;

class EquipmentCosting
{
    /**
     * Total operating cost per hour (fuel + maintenance).
     */
    public static function operatingCostPerHour(?float $fuel, ?float $maintenance): float
    {
        return round(($fuel ?? 0) + ($maintenance ?? 0), 2);
    }

    /**
     * Straight-line depreciation breakdown for owned equipment.
     *
     * @return array<string, mixed>|null
     */
    public static function depreciation(Equipment $equipment): ?array
    {
        if ($equipment->ownership_type !== 'owned') {
            return null;
        }

        $cost = (float) $equipment->purchase_cost;
        $salvage = (float) ($equipment->salvage_value ?? 0);
        $life = (int) ($equipment->useful_life_years ?? 0);

        if ($cost <= 0 || $life <= 0) {
            return null;
        }

        $maxDepreciable = max($cost - $salvage, 0);
        $annual = $maxDepreciable / $life;

        $elapsedYears = 0.0;
        if ($equipment->purchase_date) {
            $seconds = $equipment->purchase_date->diffInSeconds(now());
            $elapsedYears = max(0.0, $seconds / (365.25 * 86400));
        }

        $accumulated = min($annual * $elapsedYears, $maxDepreciable);
        $hours = (int) ($equipment->annual_working_hours ?: 2000);

        $schedule = [];
        for ($year = 1; $year <= $life; $year++) {
            $cumulative = min($annual * $year, $maxDepreciable);
            $schedule[] = [
                'year' => $year,
                'annual_depreciation' => round($annual, 2),
                'accumulated_depreciation' => round($cumulative, 2),
                'book_value' => round(max($cost - $cumulative, 0), 2),
            ];
        }

        return [
            'annual_depreciation' => round($annual, 2),
            'accumulated_depreciation' => round(max($accumulated, 0), 2),
            'book_value' => round(max($cost - $accumulated, 0), 2),
            'ownership_cost_per_hour' => $hours > 0 ? round($annual / $hours, 2) : null,
            'schedule' => $schedule,
        ];
    }
}
