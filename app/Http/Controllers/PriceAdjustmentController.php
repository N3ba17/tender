<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePriceAdjustmentRequest;
use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\PriceAdjustmentItem;
use App\Models\PriceAdjustmentRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class PriceAdjustmentController extends Controller
{
    public function index(): Response
    {
        $requests = PriceAdjustmentRequest::with(['items', 'user'])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (PriceAdjustmentRequest $request): array => [
                'id' => $request->id,
                'reference_number' => $request->reference_number,
                'status' => $request->status,
                'notes' => $request->notes,
                'items_count' => $request->items->count(),
                'submitted_by' => $request->user->name,
                'created_at' => $request->created_at->toDateString(),
                'reviewed_at' => $request->reviewed_at?->toDateString(),
            ]);

        $counts = $requests->groupBy('status')->map(fn ($group) => $group->count());

        return Inertia::render('price-requests/index', [
            'requests' => $requests,
            'counts' => [
                'total' => $requests->count(),
                'pending' => $counts->get('pending', 0),
                'approved' => $counts->get('approved', 0),
                'rejected' => $counts->get('rejected', 0),
            ],
        ]);
    }

    public function create(): Response
    {
        $materials = Material::active()->orderBy('name')->get();
        $labor = Labor::active()->orderBy('name')->get();
        $equipment = Equipment::active()->orderBy('name')->get();

        return Inertia::render('price-requests/create', [
            'materials' => $materials->map(fn (Material $m): array => [
                'id' => $m->id,
                'name' => $m->name,
                'code' => $m->code,
                'category' => $m->category,
                'uom' => $m->uom,
                'current_price' => (float) $m->current_price,
            ]),
            'labor' => $labor->map(fn (Labor $l): array => [
                'id' => $l->id,
                'name' => $l->name,
                'code' => $l->code,
                'category' => $l->category,
                'uom' => $l->uom,
                'current_price' => (float) $l->current_rate,
            ]),
            'equipment' => $equipment->map(fn (Equipment $e): array => [
                'id' => $e->id,
                'name' => $e->name,
                'code' => $e->code,
                'category' => $e->category,
                'uom' => $e->uom,
                'current_price' => (float) ($e->rental_rate ?? 0),
            ]),
        ]);
    }

    public function store(StorePriceAdjustmentRequest $request): RedirectResponse
    {
        $priceRequest = PriceAdjustmentRequest::create([
            'user_id' => $request->user()->id,
            'notes' => $request->validated('notes'),
        ]);

        foreach ($request->validated('items') as $item) {
            $currentPrice = $this->resolveCurrentPrice($item['resource_type'], $item['resource_id']);

            $priceRequest->items()->create([
                'resource_type' => $item['resource_type'],
                'resource_id' => $item['resource_id'],
                'current_price' => $currentPrice,
                'proposed_price' => $item['proposed_price'],
                'reason' => $item['reason'],
            ]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Price adjustment request submitted.']);
        Inertia::flash('created_request_id', $priceRequest->id);
        Inertia::flash('created_reference_number', $priceRequest->reference_number);

        return to_route('price-requests.index');
    }

    public function show(PriceAdjustmentRequest $priceRequest): Response
    {
        $priceRequest->load(['items', 'user', 'reviewer']);

        return Inertia::render('price-requests/show', [
            'request' => [
                'id' => $priceRequest->id,
                'reference_number' => $priceRequest->reference_number,
                'status' => $priceRequest->status,
                'notes' => $priceRequest->notes,
                'submitted_by' => $priceRequest->user->name,
                'created_at' => $priceRequest->created_at->toDateString(),
                'reviewed_by' => $priceRequest->reviewer?->name,
                'reviewed_at' => $priceRequest->reviewed_at?->toDateString(),
                'review_notes' => $priceRequest->review_notes,
                'items' => $priceRequest->items->map(fn (PriceAdjustmentItem $item): array => [
                    'id' => $item->id,
                    'resource_type' => $item->resource_type,
                    'resource_id' => $item->resource_id,
                    'current_price' => (float) $item->current_price,
                    'proposed_price' => (float) $item->proposed_price,
                    'reason' => $item->reason,
                    'resource_name' => $item->getResource()?->name ?? 'Deleted',
                    'resource_code' => $item->getResource()?->code ?? '—',
                    'resource_uom' => $item->getResource()?->uom ?? '—',
                ]),
            ],
        ]);
    }

    public function destroy(PriceAdjustmentRequest $priceRequest): RedirectResponse
    {
        if ($priceRequest->status !== 'pending') {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Only pending requests can be deleted.']);

            return to_route('price-requests.index');
        }

        $priceRequest->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Request deleted.']);

        return to_route('price-requests.index');
    }

    private function resolveCurrentPrice(string $type, int $id): float
    {
        return match ($type) {
            'material' => (float) Material::findOrFail($id)->current_price,
            'labor' => (float) Labor::findOrFail($id)->current_rate,
            'equipment' => (float) (Equipment::findOrFail($id)->rental_rate ?? 0),
            default => 0,
        };
    }
}
