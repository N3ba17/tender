<?php

use App\Models\Equipment;
use App\Models\EquipmentRate;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('guests are redirected to the login page', function () {
    auth()->logout();

    $this->get(route('equipment.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the equipment list', function () {
    $equipment = Equipment::factory()->create(['name' => 'Hydraulic Excavator 20t']);

    $this->get(route('equipment.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('equipment')
            ->has('equipment', 1)
            ->where('equipment.0.name', 'Hydraulic Excavator 20t')
            ->where('equipment.0.code', $equipment->code));
});

test('authenticated users can view a single equipment detail page', function () {
    $equipment = Equipment::factory()->owned()->create([
        'name' => 'Plate Compactor',
        'fuel_rate_per_hour' => 3.00,
        'maintenance_rate_per_hour' => 1.20,
    ]);
    $equipment->rateHistory()->create([
        'rate' => null,
        'fuel_rate_per_hour' => 3.00,
        'maintenance_rate_per_hour' => 1.20,
        'effective_date' => today(),
        'reason' => 'Initial operating cost',
    ]);

    $this->get(route('equipment.show', $equipment))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('equipment/show')
            ->where('equipment.id', $equipment->id)
            ->where('equipment.name', 'Plate Compactor')
            ->where('equipment.ownership_type', 'owned')
            ->where('equipment.operating_cost_per_hour', 4.2)
            ->where('equipment.rate_history.0.rate', null));
});

test('a rented equipment is created with a sequential code and initial history entry', function () {
    $this->post(route('equipment.store'), [
        'name' => 'Mobile Crane 35t',
        'category' => 'Lifting & Cranes',
        'ownership_type' => 'rented',
        'uom' => 'Hour',
        'rental_rate' => 120.00,
        'lessor' => 'Skyward Cranes Ltd',
        'fuel_rate_per_hour' => 14.00,
        'maintenance_rate_per_hour' => 7.00,
    ])->assertRedirect(route('equipment.index'));

    $equipment = Equipment::where('name', 'Mobile Crane 35t')->firstOrFail();

    expect($equipment->code)->toMatch('/^EQP-\d+$/')
        ->and($equipment->ownership_type)->toBe('rented')
        ->and($equipment->rental_rate)->toBe('120.00')
        ->and($equipment->rateHistory)->toHaveCount(1)
        ->and($equipment->rateHistory->first()->rate)->toBe('120.00')
        ->and($equipment->rateHistory->first()->fuel_rate_per_hour)->toBe('14.00')
        ->and($equipment->rateHistory->first()->maintenance_rate_per_hour)->toBe('7.00')
        ->and($equipment->rateHistory->first()->user_id)->toBe($this->user->id);
});

test('material and equipment codes are sequential and never repeat', function () {
    $this->post(route('equipment.store'), [
        'name' => 'Crane One',
        'ownership_type' => 'rented',
        'uom' => 'Hour',
        'rental_rate' => 100,
    ]);

    $this->post(route('equipment.store'), [
        'name' => 'Crane Two',
        'ownership_type' => 'rented',
        'uom' => 'Hour',
        'rental_rate' => 200,
    ]);

    $codes = Equipment::orderBy('id')->pluck('code')->all();

    expect($codes[0])->toBe('EQP-001')
        ->and($codes[1])->toBe('EQP-002');
});

test('storing equipment requires a name, ownership type, and uom', function () {
    $this->post(route('equipment.store'), [
        'name' => '',
        'ownership_type' => '',
        'uom' => '',
    ])->assertSessionHasErrors(['name', 'ownership_type', 'uom']);

    expect(Equipment::count())->toBe(0);
});

test('owned equipment can be created with depreciation fields', function () {
    $this->post(route('equipment.store'), [
        'name' => 'Dump Truck 15t',
        'ownership_type' => 'owned',
        'uom' => 'Hour',
        'purchase_cost' => 185000.00,
        'purchase_date' => '2020-09-01',
        'salvage_value' => 35000.00,
        'useful_life_years' => 10,
        'annual_working_hours' => 2000,
    ])->assertRedirect(route('equipment.index'));

    $equipment = Equipment::where('name', 'Dump Truck 15t')->firstOrFail();

    expect($equipment->ownership_type)->toBe('owned')
        ->and($equipment->purchase_cost)->toBe('185000.00')
        ->and($equipment->useful_life_years)->toBe(10)
        ->and($equipment->rateHistory)->toHaveCount(0);
});

test('the old adjust rate endpoint no longer exists', function () {
    $equipment = Equipment::factory()->create([
        'name' => 'Excavator',
        'rental_rate' => 80.00,
        'fuel_rate_per_hour' => 15.00,
        'maintenance_rate_per_hour' => 5.00,
    ]);

    $this->post("/equipment/{$equipment->id}/rates", [
        'rate' => 95.00,
        'fuel_rate_per_hour' => 18.00,
        'maintenance_rate_per_hour' => 6.00,
        'effective_date' => today()->toDateString(),
        'reason' => 'Market rate increase',
    ])->assertNotFound();
});

test('a piece of equipment can be deleted while preserving its rate history', function () {
    $equipment = Equipment::factory()->create(['name' => 'Backhoe']);
    $equipment->rateHistory()->create([
        'rate' => 60.00,
        'effective_date' => today(),
        'reason' => 'Initial rate',
    ]);

    $this->delete(route('equipment.destroy', $equipment))->assertRedirect(route('equipment.index'));

    $this->assertSoftDeleted('equipment', ['id' => $equipment->id]);
    expect(EquipmentRate::where('equipment_id', $equipment->id)->count())->toBe(1);
});

test('the index reports operating cost per hour from fuel and maintenance', function () {
    $equipment = Equipment::factory()->create([
        'name' => 'Pump Truck',
        'fuel_rate_per_hour' => 20.00,
        'maintenance_rate_per_hour' => 8.00,
    ]);

    $this->get(route('equipment.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('equipment.0.operating_cost_per_hour', 28)
            ->where('equipment.0.fuel_rate_per_hour', 20)
            ->where('equipment.0.maintenance_rate_per_hour', 8));
});
