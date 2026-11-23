<?php

namespace App\Http\Controllers;

use App\Concerns\ComputesPriceChanges;
use App\Http\Requests\StoreLaborRequest;
use App\Http\Requests\UpdateLaborRequest;
use App\Models\Labor;
use App\Support\CodeGenerator;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class LaborController extends Controller
{
    use ComputesPriceChanges;

    /**
     * Display a listing of the labor rate master list.
     */
    public function index(): Response
    {
        $labor = Labor::with('rateHistory')
            ->orderBy('name')
            ->get()
            ->map(fn (Labor $item): array => $this->serialize($item));

        return Inertia::render('labor', [
            'labor' => $labor,
        ]);
    }

    /**
     * Display a detailed view of a single labor role with its rate trend.
     */
    public function show(Labor $labor): Response
    {
        $labor->load('rateHistory');

        return Inertia::render('labor/show', [
            'labor' => $this->serialize($labor),
        ]);
    }

    /**
     * Store a newly created labor role with its initial rate.
     */
    public function store(StoreLaborRequest $request): RedirectResponse
    {
        $labor = Labor::create([
            ...$request->validated(),
            'code' => CodeGenerator::next('LBR', new Labor),
        ]);

        $labor->rateHistory()->create([
            'rate' => $labor->current_rate,
            'effective_date' => today(),
            'reason' => 'Initial rate on creation',
            'user_id' => $request->user()->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Labor \"{$labor->name}\" added."]);

        return to_route('labor.index');
    }

    /**
     * Update the labor role's details.
     */
    public function update(UpdateLaborRequest $request, Labor $labor): RedirectResponse
    {
        $labor->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Labor \"{$labor->name}\" updated."]);

        return to_route('labor.index');
    }

    /**
     * Remove the labor role from the master list, preserving its rate history.
     */
    public function destroy(Labor $labor): RedirectResponse
    {
        $labor->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Labor \"{$labor->name}\" removed."]);

        return to_route('labor.index');
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(Labor $labor): array
    {
        $history = $labor->rateHistory;
        $serializedHistory = [];

        $previousRate = null;
        foreach ($history->reverse()->values() as $rate) {
            $serializedHistory[] = [
                'id' => $rate->id,
                'rate' => (float) $rate->rate,
                'previous_rate' => $previousRate,
                'change_pct' => $this->changePercentage($rate->rate, $previousRate),
                'effective_date' => $rate->effective_date->toDateString(),
                'reason' => $rate->reason,
                'recorded_by' => $rate->user?->name,
            ];

            $previousRate = (float) $rate->rate;
        }

        $serializedHistory = array_reverse($serializedHistory);
        $lastAdjustment = $serializedHistory[0] ?? null;

        return [
            'id' => $labor->id,
            'name' => $labor->name,
            'code' => $labor->code,
            'category' => $labor->category,
            'uom' => $labor->uom,
            'current_rate' => (float) $labor->current_rate,
            'status' => $labor->status,
            'change_pct' => $lastAdjustment['change_pct'] ?? null,
            'risk_level' => $this->riskLevel($lastAdjustment['change_pct'] ?? null),
            'last_adjustment' => $lastAdjustment,
            'rate_history' => $serializedHistory,
        ];
    }
}
