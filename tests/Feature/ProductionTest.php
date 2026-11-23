<?php

use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\Production;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('guests are redirected to the login page', function () {
    auth()->logout();

    $this->get(route('productions.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the production list', function () {
    $production = Production::factory()->create(['name' => 'Cast 200mm RC raft slab']);

    $this->get(route('productions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('productions')
            ->has('productions', 1)
            ->where('productions.0.name', 'Cast 200mm RC raft slab')
            ->where('productions.0.code', $production->code));
});

test('a production is created with a resource basket and auto-generated code', function () {
    $material = Material::factory()->create(['name' => 'Ready-Mix C30', 'current_price' => 100.00]);
    $labor = Labor::factory()->create(['name' => 'Mason', 'current_rate' => 50.00]);
    $equipment = Equipment::factory()->create([
        'name' => 'Concrete Pump',
        'rental_rate' => 80.00,
        'fuel_rate_per_hour' => 20.00,
        'maintenance_rate_per_hour' => 10.00,
    ]);

    $response = $this->post(route('productions.store'), [
        'name' => 'Cast 200mm RC raft slab',
        'uom' => 'm³',
        'quantity' => 100,
        'job_overhead_pct' => 10,
        'company_overhead_pct' => 10,
        'contingency_pct' => 5,
        'profit_pct' => 10,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1.05, 'waste_pct' => 5],
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 0.6, 'waste_pct' => 0],
            ['resource_type' => 'equipment', 'resource_id' => $equipment->id, 'quantity_per_unit' => 0.05, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Cast 200mm RC raft slab')->firstOrFail();

    $response->assertRedirect(route('productions.show', $production));

    expect($production->code)->toMatch('/^PRD-\d+$/')
        ->and($production->status)->toBe('draft')
        ->and($production->resources)->toHaveCount(3);

    $materialLine = $production->resources->firstWhere('resource_type', 'material');
    expect($materialLine->rate)->toBe('100.00')
        ->and($materialLine->code)->toBe($material->code)
        ->and($materialLine->quantity_per_unit)->toBe('1.05')
        ->and($materialLine->waste_pct)->toBe('5.00');

    $laborLine = $production->resources->firstWhere('resource_type', 'labor');
    expect($laborLine->utilization_factor)->toBe('0.60')
        ->and($laborLine->quantity_per_unit)->toBe('1.00');

    $equipmentLine = $production->resources->firstWhere('resource_type', 'equipment');
    expect($equipmentLine->rate)->toBe('110.00');
});

test('production codes are auto-generated and sequential', function () {
    $material = Material::factory()->create(['current_price' => 10]);
    $labor = Labor::factory()->create(['current_rate' => 10]);
    $equipment = Equipment::factory()->create(['rental_rate' => 10]);

    foreach (['First Item', 'Second Item'] as $name) {
        $this->post(route('productions.store'), [
            'name' => $name,
            'uom' => 'm³',
            'quantity' => 1,
            'job_overhead_pct' => 0,
            'company_overhead_pct' => 0,
            'contingency_pct' => 0,
            'profit_pct' => 0,
            'resources' => [
                ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
            ],
        ]);
    }

    $codes = Production::orderBy('id')->pluck('code')->all();

    expect($codes[0])->toBe('PRD-001')
        ->and($codes[1])->toBe('PRD-002');
});

test('storing a production requires a name, uom, and quantity', function () {
    $this->post(route('productions.store'), [
        'name' => '',
        'uom' => '',
        'quantity' => -1,
        'resources' => [],
    ])->assertSessionHasErrors(['name', 'uom', 'quantity']);

    expect(Production::count())->toBe(0);
});

test('a production validates that resource ids exist', function () {
    $this->post(route('productions.store'), [
        'name' => 'Broken basket',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => 99999, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ])->assertSessionHasErrors(['resources']);

    expect(Production::count())->toBe(0);
});

test('a production snapshots the latest rate at save time', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Item A',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 2, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Item A')->firstOrFail();

    expect($production->resources->first()->rate)->toBe('100.00');

    $material->update(['current_price' => 120.00]);
    $material->priceHistory()->create([
        'price' => 120.00,
        'effective_date' => today(),
        'reason' => 'Market surge',
    ]);

    $production->refresh();

    expect($production->resources->first()->rate)->toBe('100.00');
});

test('a production update replaces the resource basket with fresh snapshots', function () {
    $production = Production::factory()->create(['name' => 'Old item']);
    $labor = Labor::factory()->create(['name' => 'Rigger', 'current_rate' => 30.00]);

    $this->put(route('productions.update', $production), [
        'name' => 'New item',
        'uom' => 'm²',
        'quantity' => 50,
        'status' => 'finalized',
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 0.75, 'waste_pct' => 0],
        ],
    ])->assertRedirect(route('productions.show', $production));

    $production->refresh();

    expect($production->name)->toBe('New item')
        ->and($production->uom)->toBe('m²')
        ->and($production->status)->toBe('finalized')
        ->and($production->resources)->toHaveCount(1)
        ->and($production->resources->first()->rate)->toBe('30.00')
        ->and($production->resources->first()->utilization_factor)->toBe('0.75');
});

test('the cost ladder is computed with compounding percentages', function () {
    $production = Production::factory()->create([
        'name' => 'Clean item',
        'quantity' => 1,
        'job_overhead_pct' => 10,
        'company_overhead_pct' => 10,
        'contingency_pct' => 0,
        'profit_pct' => 0,
    ]);

    $production->resources()->create([
        'resource_type' => 'material',
        'code' => 'MAT-001',
        'name' => 'Cement',
        'uom' => 'Bag',
        'quantity_per_unit' => 1,
        'rate' => 100.00,
        'waste_pct' => 0,
        'sort_order' => 0,
    ]);

    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->component('productions/show')
            ->where('production.direct_cost', 100)
            ->where('production.job_overhead_amount', 10)
            ->where('production.company_overhead_amount', 11)
            ->where('production.unit_rate', 100)
            ->where('production.margin_pct', 21)
            ->where('production.total_cost', 121));
});

test('the cost ladder includes labor utilization in direct cost', function () {
    $production = Production::factory()->create([
        'name' => 'Labor item',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
    ]);

    $production->resources()->create([
        'resource_type' => 'labor',
        'code' => 'LBR-001',
        'name' => 'Mason',
        'uom' => 'Hour',
        'quantity_per_unit' => 1,
        'utilization_factor' => 0.5,
        'rate' => 50.00,
        'waste_pct' => 0,
        'sort_order' => 0,
    ]);

    // no_of_labor (1) × quantity_per_unit (1) × utilization (0.5) × rate (50) = 25
    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->component('productions/show')
            ->where('production.direct_cost', 25)
            ->where('production.lines.0.utilization_factor', 0.5)
            ->where('production.lines.0.no_of_labor', 1)
            ->where('production.lines.0.line_cost_per_unit', 25));
});

test('a production line flags when the master rate has moved since snapshot', function () {
    $material = Material::factory()->create(['name' => 'Steel', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Steel item',
        'uom' => 'Tonne',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $material->update(['current_price' => 130.00]);
    $material->priceHistory()->create([
        'price' => 130.00,
        'effective_date' => today(),
        'reason' => 'Market surge',
    ]);

    $production = Production::where('name', 'Steel item')->firstOrFail();

    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.lines.0.rate', 130)
            ->where('production.lines.0.latest_rate', 130)
            ->where('production.lines.0.stored_rate', 100)
            ->where('production.lines.0.rate_stale', true));
});

test('a production can be deleted', function () {
    $production = Production::factory()->create(['name' => 'Temp item']);
    $production->resources()->create([
        'resource_type' => 'material',
        'name' => 'Cement',
        'quantity_per_unit' => 1,
        'rate' => 10,
        'sort_order' => 0,
    ]);

    $this->delete(route('productions.destroy', $production))->assertRedirect(route('productions.index'));

    $this->assertSoftDeleted('productions', ['id' => $production->id]);
});

test('deleting a production preserves its resource snapshot lines', function () {
    $production = Production::factory()->create();
    $production->resources()->create([
        'resource_type' => 'labor',
        'name' => 'Mason',
        'quantity_per_unit' => 1,
        'utilization_factor' => 1,
        'rate' => 10,
        'sort_order' => 0,
    ]);

    $this->delete(route('productions.destroy', $production));

    expect($production->resources()->count())->toBe(1);
});

test('labor utilization factor calculates correct line cost', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Utilization test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 0.5, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Utilization test')->firstOrFail();

    // no_of_labor (1) × quantity_per_unit (1) × utilization (0.5) × rate (50) = 25
    expect($production->resources->first()->lineCostPerUnit())->toBe(25.00);
});

test('labor with full utilization calculates correct line cost', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Full utilization test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 1, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Full utilization test')->firstOrFail();

    // no_of_labor (1) × quantity_per_unit (1) × utilization (1) × rate (50) = 50
    expect($production->resources->first()->lineCostPerUnit())->toBe(50.00);
});

test('labor without utilization factor defaults to 1', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Default utilization test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Default utilization test')->firstOrFail();

    expect($production->resources->first()->utilization_factor)->toBe('1.00')
        ->and($production->resources->first()->no_of_labor)->toBe(1)
        ->and($production->resources->first()->quantity_per_unit)->toBe('1.00');
});

test('a production can reference another production as a sub-resource', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child Production',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 2, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child Production')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Parent Production',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 3, 'waste_pct' => 10],
        ],
    ]);

    $parent = Production::where('name', 'Parent Production')->firstOrFail();

    expect($parent->resources)->toHaveCount(1);

    $line = $parent->resources->first();
    expect($line->resource_type)->toBe('production')
        ->and($line->resource_id)->toBe($child->id)
        ->and($line->code)->toBe($child->code)
        ->and($line->quantity_per_unit)->toBe('3.00')
        ->and($line->waste_pct)->toBe('10.00');
});

test('sub-production cost resolves live from child unit rate', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 2, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Parent',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $parent = Production::where('name', 'Parent')->firstOrFail();

    // Child unit_rate = 200 (2 * 100)
    // Parent direct_cost = 1 * 200 * 1.0 = 200
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 200)
            ->where('production.unit_rate', 200));
});

test('sub-production with quantity and waste computes correctly', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Parent',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 3, 'waste_pct' => 10],
        ],
    ]);

    $parent = Production::where('name', 'Parent')->firstOrFail();

    // Child unit_rate = 100 (1 * 100)
    // Parent direct_cost = 3 * 100 * 1.10 = 330
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 330));
});

test('self-reference is rejected', function () {
    $this->post(route('productions.store'), [
        'name' => 'Solo',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [],
    ]);

    $production = Production::where('name', 'Solo')->firstOrFail();

    $this->put(route('productions.update', $production), [
        'name' => 'Solo',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $production->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ])->assertSessionHasErrors(['resources']);
});

test('circular reference is rejected', function () {
    $this->post(route('productions.store'), [
        'name' => 'A',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [],
    ]);

    $this->post(route('productions.store'), [
        'name' => 'B',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [],
    ]);

    $a = Production::where('name', 'A')->firstOrFail();
    $b = Production::where('name', 'B')->firstOrFail();

    // A references B
    $this->put(route('productions.update', $a), [
        'name' => 'A',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $b->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ])->assertRedirect();

    // B tries to reference A → cycle (A→B→A)
    $this->put(route('productions.update', $b), [
        'name' => 'B',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $a->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ])->assertSessionHasErrors(['resources']);
});

test('deep nesting works with three levels', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    // Level 1: material-only
    $this->post(route('productions.store'), [
        'name' => 'Level 1',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $level1 = Production::where('name', 'Level 1')->firstOrFail();

    // Level 2: references Level 1
    $this->post(route('productions.store'), [
        'name' => 'Level 2',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $level1->id, 'quantity_per_unit' => 2, 'waste_pct' => 0],
        ],
    ]);

    $level2 = Production::where('name', 'Level 2')->firstOrFail();

    // Level 3: references Level 2
    $this->post(route('productions.store'), [
        'name' => 'Level 3',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $level2->id, 'quantity_per_unit' => 3, 'waste_pct' => 0],
        ],
    ]);

    $level3 = Production::where('name', 'Level 3')->firstOrFail();

    // Level 1 unit_rate = 100
    // Level 2 unit_rate = 2 * 100 = 200
    // Level 3 direct_cost = 3 * 200 = 600
    $this->get(route('productions.show', $level3))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 600)
            ->where('production.unit_rate', 600));
});

test('sub-production rate change reflects live in parent', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Parent',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $parent = Production::where('name', 'Parent')->firstOrFail();

    // Before: child unit_rate = 100, parent direct_cost = 100
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 100));

    // Change child's material price
    $material->update(['current_price' => 200.00]);
    $material->priceHistory()->create([
        'price' => 200.00,
        'effective_date' => today(),
        'reason' => 'Price increase',
    ]);

    // Parent should now resolve child's live unit_rate = 200
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 200));
});

test('soft-deleted sub-production still resolves', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Parent',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $parent = Production::where('name', 'Parent')->firstOrFail();

    // Soft-delete the child
    $child->delete();

    // Parent should still resolve the child's rate (100)
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 100));
});

test('sub-production picker excludes self and descendants', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'A',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $a = Production::where('name', 'A')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'B',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'production', 'resource_id' => $a->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $b = Production::where('name', 'B')->firstOrFail();

    // A references B, so A's picker should not include B or its descendants
    $this->get(route('productions.show', $a))
        ->assertInertia(fn (Assert $page) => $page
            ->where('subProductions.0.code', $b->code)
            ->missing('subProductions.1'));
});

test('labor line cost multiplies headcount by quantity, utilization and rate', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Headcount test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            [
                'resource_type' => 'labor',
                'resource_id' => $labor->id,
                'quantity_per_unit' => 2,
                'utilization_factor' => 0.5,
                'no_of_labor' => 3,
                'waste_pct' => 0,
            ],
        ],
    ]);

    $production = Production::where('name', 'Headcount test')->firstOrFail();
    $line = $production->resources->first();

    // 3 laborers × 2 hours × 0.5 utilization × 50/hr = 150
    expect($line->no_of_labor)->toBe(3)
        ->and($line->lineCostPerUnit())->toBe(150.00);

    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 150)
            ->where('production.lines.0.no_of_labor', 3)
            ->where('production.lines.0.quantity_per_unit', 2)
            ->where('production.lines.0.line_cost_per_unit', 150));
});

test('labor quantity per unit is stored as sent and drives the line cost', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Hourly quantity test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 8, 'utilization_factor' => 1, 'no_of_labor' => 2, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Hourly quantity test')->firstOrFail();
    $line = $production->resources->first();

    expect($line->quantity_per_unit)->toBe('8.00')
        // 2 laborers × 8 hours × 1 × 50/hr = 800
        ->and($line->lineCostPerUnit())->toBe(800.00);
});

test('utilization factor above one is accepted', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Over utilization test',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 1.5, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Over utilization test')->firstOrFail();
    $line = $production->resources->first();

    expect($line->utilization_factor)->toBe('1.50')
        // 1 × 1 × 1.5 × 50 = 75
        ->and($line->lineCostPerUnit())->toBe(75.00);
});

test('no of labor must be an integer between zero and 999', function () {
    $labor = Labor::factory()->create(['current_rate' => 50.00]);

    $payload = [
        'name' => 'Headcount validation',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'no_of_labor' => -1],
        ],
    ];

    $this->post(route('productions.store'), $payload)
        ->assertSessionHasErrors(['resources.0.no_of_labor']);

    $payload['resources'][0]['no_of_labor'] = 1000;
    $this->post(route('productions.store'), $payload)
        ->assertSessionHasErrors(['resources.0.no_of_labor']);

    $payload['resources'][0]['no_of_labor'] = 2.5;
    $this->post(route('productions.store'), $payload)
        ->assertSessionHasErrors(['resources.0.no_of_labor']);
});

test('labor lines never apply a waste allowance', function () {
    $production = Production::factory()->create([
        'name' => 'Wasted labor',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
    ]);

    $production->resources()->create([
        'resource_type' => 'labor',
        'code' => 'LBR-001',
        'name' => 'Mason',
        'uom' => 'Hour',
        'quantity_per_unit' => 1,
        'utilization_factor' => 1,
        'no_of_labor' => 1,
        'rate' => 50.00,
        'waste_pct' => 25,
        'sort_order' => 0,
    ]);

    $line = $production->resources->first();

    expect($line->lineCostPerUnit())->toBe(50.00);

    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 50)
            ->where('production.lines.0.line_cost_per_unit', 50));
});

test('the model line cost and the controller breakdown agree', function () {
    $labor = Labor::factory()->create(['current_rate' => 42.50]);

    $this->post(route('productions.store'), [
        'name' => 'Parity test',
        'uom' => 'm³',
        'quantity' => 3,
        'job_overhead_pct' => 10,
        'company_overhead_pct' => 5,
        'contingency_pct' => 2.5,
        'profit_pct' => 12,
        'resources' => [
            [
                'resource_type' => 'labor',
                'resource_id' => $labor->id,
                'quantity_per_unit' => 4,
                'utilization_factor' => 0.75,
                'no_of_labor' => 2,
                'waste_pct' => 0,
            ],
        ],
    ]);

    $production = Production::where('name', 'Parity test')->firstOrFail();
    $modelCost = $production->resources->first()->lineCostPerUnit();

    // 2 × 4 × 0.75 × 42.50 = 255
    expect($modelCost)->toBe(255.00);

    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 255)
            ->where('production.lines.0.line_cost_per_unit', 255));
});

test('breakdown groups direct cost by resource type', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);
    $labor = Labor::factory()->create(['name' => 'Mason', 'current_rate' => 50.00]);
    $equipment = Equipment::factory()->create([
        'rental_rate' => 80.00,
        'fuel_rate_per_hour' => 20.00,
        'maintenance_rate_per_hour' => 10.00,
    ]);

    $this->post(route('productions.store'), [
        'name' => 'Group child',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Group child')->firstOrFail();

    $this->post(route('productions.store'), [
        'name' => 'Grouped basket',
        'uom' => 'm³',
        'quantity' => 4,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 2, 'waste_pct' => 0],
            ['resource_type' => 'labor', 'resource_id' => $labor->id, 'quantity_per_unit' => 1, 'utilization_factor' => 1, 'no_of_labor' => 1, 'waste_pct' => 0],
            ['resource_type' => 'equipment', 'resource_id' => $equipment->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Grouped basket')->firstOrFail();

    // material 2×100, labor 1×1×1×50, equipment 110, sub-production 1×child unit_rate 100
    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.groups.material', 200)
            ->where('production.groups.labor', 50)
            ->where('production.groups.equipment', 110)
            ->where('production.groups.production', 100)
            ->where('production.direct_cost', 460));
});

test('unit rate divides the subtotal by quantity before applying markups', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Batch of 10',
        'uom' => 'm³',
        'quantity' => 10,
        'job_overhead_pct' => 10,
        'company_overhead_pct' => 10,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Batch of 10')->firstOrFail();

    // Subtotal 100 ÷ Qty 10 = 10 per unit → +10% job = 1 → +10% company = 1.10
    // Unit Rate = 10 (subtotal only) → margin = 2.10 / 10 = 21% → total = 12.10 × 10 = 121
    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 100)
            ->where('production.direct_cost_per_unit', 10)
            ->where('production.job_overhead_amount', 1)
            ->where('production.company_overhead_amount', 1.1)
            ->where('production.unit_rate', 10)
            ->where('production.margin_pct', 21)
            ->where('production.total_cost', 121));
});

test('margin and total cost follow the divided unit rate', function () {
    $material = Material::factory()->create(['name' => 'Aggregates', 'current_price' => 100.00]);

    $this->post(route('productions.store'), [
        'name' => 'Priced batch',
        'uom' => 'm³',
        'quantity' => 4,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 20,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $production = Production::where('name', 'Priced batch')->firstOrFail();

    // Subtotal 100 ÷ Qty 4 = 25 per unit (Unit Rate) → +20% profit = 5
    // Margin = 5 / 25 = 20% → Total = (25 + 5) × 4 = 120
    $this->get(route('productions.show', $production))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 100)
            ->where('production.direct_cost_per_unit', 25)
            ->where('production.profit_amount', 5)
            ->where('production.unit_rate', 25)
            ->where('production.unit_cost', 30)
            ->where('production.margin_pct', 20)
            ->where('production.margin_amount', 5)
            ->where('production.total_cost', 120));
});

test('sub-production lines skip the quantity division', function () {
    $material = Material::factory()->create(['name' => 'Cement', 'current_price' => 50.00]);

    $this->post(route('productions.store'), [
        'name' => 'Child quarry',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $child = Production::where('name', 'Child quarry')->firstOrFail();

    // Child unit rate = 50 (already per m³)
    $this->post(route('productions.store'), [
        'name' => 'Parent with child',
        'uom' => 'm³',
        'quantity' => 10,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 10,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [
            ['resource_type' => 'material', 'resource_id' => $material->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
            ['resource_type' => 'production', 'resource_id' => $child->id, 'quantity_per_unit' => 1, 'waste_pct' => 0],
        ],
    ]);

    $parent = Production::where('name', 'Parent with child')->firstOrFail();

    // Batch material 50 ÷ Qty 10 = 5, sub-production kept at 50 → Unit Rate 55
    // +10% company = 5.50 → margin 5.50 / 55 = 10% → Total = 60.50 × 10 = 605
    $this->get(route('productions.show', $parent))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.direct_cost', 100)
            ->where('production.groups.production', 50)
            ->where('production.unit_rate', 55)
            ->where('production.company_overhead_amount', 5.5)
            ->where('production.margin_pct', 10)
            ->where('production.unit_cost', 60.5)
            ->where('production.total_cost', 605));
});
