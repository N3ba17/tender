<?php

namespace App\Support;

use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\Production;

class ResourceRates
{
    /**
     * Latest effective rate for a master resource by type. For equipment this
     * is the full all-in rate (rental or ownership cost + fuel + maintenance).
     * For productions this is the computed unit_rate from the cost ladder.
     *
     * @return array<string, mixed>|null
     */
    public static function snapshot(string $type, int $id): ?array
    {
        return match ($type) {
            'material' => self::material($id),
            'labor' => self::labor($id),
            'equipment' => self::equipment($id),
            'production' => self::production($id),
            default => null,
        };
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function material(int $id): ?array
    {
        $material = Material::withTrashed()->find($id);

        if (! $material) {
            return null;
        }

        return [
            'code' => $material->code,
            'name' => $material->name,
            'uom' => $material->uom,
            'rate' => $material->current_price !== null ? (float) $material->current_price : null,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function labor(int $id): ?array
    {
        $labor = Labor::withTrashed()->find($id);

        if (! $labor) {
            return null;
        }

        return [
            'code' => $labor->code,
            'name' => $labor->name,
            'uom' => $labor->uom,
            'rate' => $labor->current_rate !== null ? (float) $labor->current_rate : null,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function equipment(int $id): ?array
    {
        $equipment = Equipment::withTrashed()->find($id);

        if (! $equipment) {
            return null;
        }

        $operating = EquipmentCosting::operatingCostPerHour(
            $equipment->fuel_rate_per_hour !== null ? (float) $equipment->fuel_rate_per_hour : null,
            $equipment->maintenance_rate_per_hour !== null ? (float) $equipment->maintenance_rate_per_hour : null,
        );

        $ownership = $equipment->ownership_type === 'rented'
            ? ($equipment->rental_rate !== null ? (float) $equipment->rental_rate : null)
            : (EquipmentCosting::depreciation($equipment)['ownership_cost_per_hour'] ?? null);

        return [
            'code' => $equipment->code,
            'name' => $equipment->name,
            'uom' => $equipment->uom,
            'rate' => $ownership !== null ? round($ownership + $operating, 2) : null,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function production(int $id): ?array
    {
        $production = Production::withTrashed()->find($id);

        if (! $production) {
            return null;
        }

        $production->load('resources');

        $breakdown = ProductionCosting::breakdown($production);

        return [
            'code' => $production->code,
            'name' => $production->name,
            'uom' => $production->uom,
            'rate' => $breakdown['unit_rate'],
        ];
    }
}
