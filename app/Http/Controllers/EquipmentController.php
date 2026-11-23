<?php

namespace App\Http\Controllers;

use App\Concerns\ComputesPriceChanges;
use App\Http\Requests\StoreEquipmentRequest;
use App\Http\Requests\UpdateEquipmentRequest;
use App\Models\Equipment;
use App\Support\CodeGenerator;
use App\Support\EquipmentCosting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EquipmentController extends Controller
{
    use ComputesPriceChanges;

    /**
     * Display a listing of the equipment fleet.
     */
    public function index(): Response
    {
        $equipment = Equipment::with('rateHistory')
            ->orderBy('name')
            ->get()
            ->map(fn (Equipment $item): array => $this->serialize($item));

        return Inertia::render('equipment', [
            'equipment' => $equipment,
        ]);
    }

    /**
     * Display a detailed view of a single piece of equipment.
     */
    public function show(Equipment $equipment): Response
    {
        $equipment->load('rateHistory');

        return Inertia::render('equipment/show', [
            'equipment' => $this->serialize($equipment),
        ]);
    }

    /**
     * Store a newly created piece of equipment with its initial rental rate.
     */
    public function store(StoreEquipmentRequest $request): RedirectResponse
    {
        $equipment = Equipment::create([
            ...$request->validated(),
            'code' => CodeGenerator::next('EQP', new Equipment),
        ]);

        if ($equipment->ownership_type === 'rented' && $equipment->rental_rate !== null) {
            $equipment->rateHistory()->create([
                'rate' => $equipment->rental_rate,
                'fuel_rate_per_hour' => $equipment->fuel_rate_per_hour,
                'maintenance_rate_per_hour' => $equipment->maintenance_rate_per_hour,
                'effective_date' => today(),
                'reason' => 'Initial rate on creation',
                'user_id' => $request->user()->id,
            ]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => "Equipment \"{$equipment->name}\" added."]);

        return to_route('equipment.index');
    }

    /**
     * Update the equipment's details.
     */
    public function update(UpdateEquipmentRequest $request, Equipment $equipment): RedirectResponse
    {
        $equipment->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Equipment \"{$equipment->name}\" updated."]);

        return to_route('equipment.index');
    }

    /**
     * Remove the equipment from the fleet, preserving its rate history.
     */
    public function destroy(Equipment $equipment): RedirectResponse
    {
        $equipment->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Equipment \"{$equipment->name}\" removed."]);

        return to_route('equipment.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(Equipment $equipment): array
    {
        $history = $equipment->rateHistory;
        $serializedHistory = [];

        $previousRate = null;
        foreach ($history->reverse()->values() as $rate) {
            $serializedHistory[] = [
                'id' => $rate->id,
                'rate' => $rate->rate !== null ? (float) $rate->rate : null,
                'previous_rate' => $previousRate,
                'change_pct' => $rate->rate !== null ? $this->changePercentage($rate->rate, $previousRate) : null,
                'fuel_rate_per_hour' => $rate->fuel_rate_per_hour !== null ? (float) $rate->fuel_rate_per_hour : null,
                'maintenance_rate_per_hour' => $rate->maintenance_rate_per_hour !== null ? (float) $rate->maintenance_rate_per_hour : null,
                'effective_date' => $rate->effective_date->toDateString(),
                'reason' => $rate->reason,
                'recorded_by' => $rate->user?->name,
            ];

            $previousRate = $rate->rate !== null ? (float) $rate->rate : $previousRate;
        }

        $serializedHistory = array_reverse($serializedHistory);
        $lastAdjustment = $serializedHistory[0] ?? null;

        $operatingCost = EquipmentCosting::operatingCostPerHour(
            $equipment->fuel_rate_per_hour !== null ? (float) $equipment->fuel_rate_per_hour : null,
            $equipment->maintenance_rate_per_hour !== null ? (float) $equipment->maintenance_rate_per_hour : null,
        );

        $depreciation = EquipmentCosting::depreciation($equipment);

        $ownershipCostPerHour = $equipment->ownership_type === 'rented'
            ? ($equipment->rental_rate !== null ? (float) $equipment->rental_rate : null)
            : ($depreciation['ownership_cost_per_hour'] ?? null);

        $totalRatePerHour = $ownershipCostPerHour !== null
            ? round($ownershipCostPerHour + $operatingCost, 2)
            : null;

        return [
            'id' => $equipment->id,
            'name' => $equipment->name,
            'code' => $equipment->code,
            'category' => $equipment->category,
            'brand_model' => $equipment->brand_model,
            'serial_number' => $equipment->serial_number,
            'plate_number' => $equipment->plate_number,
            'ownership_type' => $equipment->ownership_type,
            'uom' => $equipment->uom,
            'status' => $equipment->status,
            'rental_rate' => $equipment->rental_rate !== null ? (float) $equipment->rental_rate : null,
            'lessor' => $equipment->lessor,
            'purchase_cost' => $equipment->purchase_cost !== null ? (float) $equipment->purchase_cost : null,
            'purchase_date' => $equipment->purchase_date?->toDateString(),
            'salvage_value' => (float) ($equipment->salvage_value ?? 0),
            'useful_life_years' => $equipment->useful_life_years,
            'annual_working_hours' => (int) ($equipment->annual_working_hours ?: 2000),
            'fuel_rate_per_hour' => $equipment->fuel_rate_per_hour !== null ? (float) $equipment->fuel_rate_per_hour : null,
            'maintenance_rate_per_hour' => $equipment->maintenance_rate_per_hour !== null ? (float) $equipment->maintenance_rate_per_hour : null,
            'operating_cost_per_hour' => $operatingCost,
            'depreciation' => $depreciation,
            'ownership_cost_per_hour' => $ownershipCostPerHour,
            'total_rate_per_hour' => $totalRatePerHour,
            'change_pct' => $lastAdjustment['change_pct'] ?? null,
            'risk_level' => $this->riskLevel($lastAdjustment['change_pct'] ?? null),
            'last_rate_adjustment' => $lastAdjustment,
            'rate_history' => $serializedHistory,
        ];
    }
}
