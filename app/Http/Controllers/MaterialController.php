<?php

namespace App\Http\Controllers;

use App\Concerns\ComputesPriceChanges;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Requests\UpdateMaterialRequest;
use App\Models\Material;
use App\Models\MaterialPrice;
use App\Support\CodeGenerator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
{
    use ComputesPriceChanges;

    /**
     * Display a listing of the raw material master list.
     */
    public function index(): Response
    {
        $materials = Material::with('priceHistory')
            ->orderBy('name')
            ->get()
            ->map(fn (Material $material): array => $this->serialize($material));

        return Inertia::render('materials', [
            'materials' => $materials,
            'auditLog' => $this->auditLog(),
        ]);
    }

    /**
     * Display a detailed view of a single material with its price trend.
     */
    public function show(Material $material): Response
    {
        $material->load('priceHistory');

        return Inertia::render('materials/show', [
            'material' => $this->serialize($material),
        ]);
    }

    /**
     * Store a newly created material with its initial price.
     */
    public function store(StoreMaterialRequest $request): RedirectResponse
    {
        $material = Material::create([
            ...$request->validated(),
            'code' => CodeGenerator::next('MAT', new Material),
        ]);

        $material->priceHistory()->create([
            'price' => $material->current_price,
            'effective_date' => today(),
            'reason' => 'Initial price on creation',
            'user_id' => $request->user()->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Material \"{$material->name}\" added."]);

        return to_route('materials.index');
    }

    /**
     * Update the material's details.
     */
    public function update(UpdateMaterialRequest $request, Material $material): RedirectResponse
    {
        $material->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Material \"{$material->name}\" updated."]);

        return to_route('materials.index');
    }

    /**
     * Remove the material from the master list, preserving its price history.
     */
    public function destroy(Material $material): RedirectResponse
    {
        $material->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Material \"{$material->name}\" removed."]);

        return to_route('materials.index');
    }

    /**
     * Build the cross-material price revision audit log.
     *
     * @return array<int, array<string, mixed>>
     */
    private function auditLog(): array
    {
        $prices = MaterialPrice::with(['material' => fn ($q) => $q->withTrashed(), 'user'])
            ->orderBy('effective_date')
            ->orderBy('id')
            ->get();

        $historyByMaterial = $prices->groupBy('material_id');

        return $prices
            ->map(fn (MaterialPrice $price): array => $this->serializeAuditEntry($price, $historyByMaterial[$price->material_id]))
            ->sortByDesc('effective_date')
            ->values()
            ->all();
    }

    /**
     * @param  Collection<int, MaterialPrice>  $materialHistory
     * @return array<string, mixed>
     */
    private function serializeAuditEntry(MaterialPrice $price, Collection $materialHistory): array
    {
        $index = $materialHistory->search(fn (MaterialPrice $candidate): bool => $candidate->id === $price->id);
        $previous = $index > 0 ? $materialHistory->get($index - 1) : null;

        $oldPrice = $previous !== null ? (float) $previous->price : null;

        return [
            'id' => $price->id,
            'material_id' => $price->material_id,
            'material_name' => $price->material->name,
            'code' => $price->material->code,
            'uom' => $price->material->uom,
            'price' => (float) $price->price,
            'old_price' => $oldPrice,
            'change_pct' => $this->changePercentage($price->price, $oldPrice),
            'effective_date' => $price->effective_date->toDateString(),
            'reason' => $price->reason,
            'recorded_by' => $price->user?->name,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(Material $material): array
    {
        $history = $material->priceHistory;
        $serializedHistory = [];

        $previousPrice = null;
        foreach ($history->reverse()->values() as $price) {
            $serializedHistory[] = [
                'id' => $price->id,
                'price' => (float) $price->price,
                'previous_price' => $previousPrice,
                'change_pct' => $this->changePercentage($price->price, $previousPrice),
                'effective_date' => $price->effective_date->toDateString(),
                'reason' => $price->reason,
                'recorded_by' => $price->user?->name,
            ];

            $previousPrice = (float) $price->price;
        }

        $serializedHistory = array_reverse($serializedHistory);
        $lastAdjustment = $serializedHistory[0] ?? null;

        return [
            'id' => $material->id,
            'name' => $material->name,
            'code' => $material->code,
            'category' => $material->category,
            'supplier' => $material->supplier,
            'lead_time_days' => $material->lead_time_days,
            'uom' => $material->uom,
            'current_price' => (float) $material->current_price,
            'status' => $material->status,
            'change_pct' => $lastAdjustment['change_pct'] ?? null,
            'risk_level' => $this->riskLevel($lastAdjustment['change_pct'] ?? null),
            'last_adjustment' => $lastAdjustment,
            'price_history' => $serializedHistory,
        ];
    }
}
