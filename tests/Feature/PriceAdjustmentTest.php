<?php

use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\PriceAdjustmentRequest;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('guests are redirected to the login page', function () {
    auth()->logout();

    $this->get(route('price-requests.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the price requests list', function () {
    $this->get(route('price-requests.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('price-requests/index')
            ->has('requests')
            ->has('counts'));
});

test('authenticated users can view the create form', function () {
    Material::factory()->create(['name' => 'Cement']);
    Labor::factory()->create(['name' => 'Worker']);
    Equipment::factory()->create(['name' => 'Excavator']);

    $this->get(route('price-requests.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('price-requests/create')
            ->has('materials', 1)
            ->has('labor', 1)
            ->has('equipment', 1));
});

test('authenticated users can submit a price adjustment request', function () {
    $material = Material::factory()->create(['current_price' => 100.00]);
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('price-requests.store'), [
        'notes' => 'Market adjustment',
        'items' => [
            [
                'resource_type' => 'material',
                'resource_id' => $material->id,
                'proposed_price' => 120.00,
                'reason' => 'Price increase',
            ],
            [
                'resource_type' => 'labor',
                'resource_id' => $labor->id,
                'proposed_price' => 55.00,
                'reason' => 'Rate adjustment',
            ],
        ],
    ])->assertRedirect();

    $this->assertDatabaseHas('price_adjustment_requests', [
        'user_id' => $this->user->id,
        'status' => 'pending',
        'notes' => 'Market adjustment',
    ]);

    $request = PriceAdjustmentRequest::first();
    $this->assertDatabaseHas('price_adjustment_items', [
        'request_id' => $request->id,
        'resource_type' => 'material',
        'resource_id' => $material->id,
        'current_price' => 100.00,
        'proposed_price' => 120.00,
        'reason' => 'Price increase',
    ]);
    $this->assertDatabaseHas('price_adjustment_items', [
        'request_id' => $request->id,
        'resource_type' => 'labor',
        'resource_id' => $labor->id,
        'current_price' => 50.00,
        'proposed_price' => 55.00,
        'reason' => 'Rate adjustment',
    ]);
});

test('authenticated users can view a price request detail', function () {
    $material = Material::factory()->create(['current_price' => 100.00]);

    $request = PriceAdjustmentRequest::create([
        'user_id' => $this->user->id,
        'status' => 'pending',
        'notes' => 'Test request',
    ]);

    $request->items()->create([
        'resource_type' => 'material',
        'resource_id' => $material->id,
        'current_price' => 100.00,
        'proposed_price' => 120.00,
        'reason' => 'Market increase',
    ]);

    $this->get(route('price-requests.show', $request))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('price-requests/show')
            ->where('request.id', $request->id)
            ->where('request.status', 'pending')
            ->has('request.items', 1));
});

test('authenticated users can delete a pending request', function () {
    $request = PriceAdjustmentRequest::create([
        'user_id' => $this->user->id,
        'status' => 'pending',
    ]);

    $this->delete(route('price-requests.destroy', $request))->assertRedirect();

    $this->assertDatabaseMissing('price_adjustment_requests', ['id' => $request->id]);
});

test('cannot delete a non-pending request', function () {
    $request = PriceAdjustmentRequest::create([
        'user_id' => $this->user->id,
        'status' => 'approved',
    ]);

    $this->delete(route('price-requests.destroy', $request))->assertRedirect();

    $this->assertDatabaseHas('price_adjustment_requests', ['id' => $request->id, 'status' => 'approved']);
});

test('validation requires items', function () {
    $this->post(route('price-requests.store'), [
        'notes' => 'Test',
        'items' => [],
    ])->assertSessionHasErrors('items');
});

test('validation requires proposed_price and reason for each item', function () {
    $material = Material::factory()->create();

    $this->post(route('price-requests.store'), [
        'items' => [
            [
                'resource_type' => 'material',
                'resource_id' => $material->id,
            ],
        ],
    ])->assertSessionHasErrors(['items.0.proposed_price', 'items.0.reason']);
});

test('material controller no longer has adjustPrice route', function () {
    $material = Material::factory()->create();

    $this->post("/materials/{$material->id}/prices", [
        'price' => 200,
        'effective_date' => today()->toDateString(),
        'reason' => 'Test',
    ])->assertNotFound();
});

test('labor controller no longer has adjustRate route', function () {
    $labor = Labor::factory()->create();

    $this->post("/labor/{$labor->id}/rates", [
        'rate' => 100,
        'effective_date' => today()->toDateString(),
        'reason' => 'Test',
    ])->assertNotFound();
});

test('equipment controller no longer has adjustRate route', function () {
    $equipment = Equipment::factory()->create();

    $this->post("/equipment/{$equipment->id}/rates", [
        'rate' => 100,
        'effective_date' => today()->toDateString(),
        'reason' => 'Test',
    ])->assertNotFound();
});
