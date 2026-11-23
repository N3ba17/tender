<?php

use App\Models\Material;
use App\Models\MaterialPrice;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('guests are redirected to the login page', function () {
    auth()->logout();

    $this->get(route('materials.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the material list', function () {
    $material = Material::factory()->create(['name' => 'Portland Cement']);

    $this->get(route('materials.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('materials')
            ->has('materials', 1)
            ->where('materials.0.name', 'Portland Cement'));
});

test('authenticated users can view a single material detail page', function () {
    $material = Material::factory()->create(['name' => 'Rebar B500', 'current_price' => 150.00]);
    $material->priceHistory()->create([
        'price' => 120.00,
        'effective_date' => today()->subMonth(),
        'reason' => 'Previous price',
    ]);
    $material->priceHistory()->create([
        'price' => 150.00,
        'effective_date' => today(),
        'reason' => 'Market surge',
    ]);

    $this->get(route('materials.show', $material))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('materials/show')
            ->where('material.id', $material->id)
            ->where('material.name', 'Rebar B500')
            ->where('material.change_pct', 25)
            ->has('material.price_history', 2)
            ->where('material.price_history.0.price', 150));
});

test('a material can be deleted from the show page', function () {
    $material = Material::factory()->create(['name' => 'Gravel']);

    $this->delete(route('materials.destroy', $material))->assertRedirect(route('materials.index'));

    $this->assertSoftDeleted('materials', ['id' => $material->id]);
});

test('a new material is created with its initial price history entry', function () {
    $response = $this->post(route('materials.store'), [
        'name' => 'Crushed Granite Aggregate 20mm',
        'uom' => 'm³',
        'current_price' => 42.00,
    ]);

    $response->assertRedirect(route('materials.index'));

    $material = Material::where('name', 'Crushed Granite Aggregate 20mm')->firstOrFail();

    expect($material->code)->toMatch('/^MAT-\d+$/')
        ->and($material->current_price)->toBe('42.00')
        ->and($material->status)->toBe('active')
        ->and($material->priceHistory)->toHaveCount(1)
        ->and($material->priceHistory->first()->price)->toBe('42.00')
        ->and($material->priceHistory->first()->user_id)->toBe($this->user->id);
});

test('material codes are auto-generated and sequential', function () {
    $this->post(route('materials.store'), [
        'name' => 'First Material',
        'uom' => 'kg',
        'current_price' => 10,
    ]);
    $this->post(route('materials.store'), [
        'name' => 'Second Material',
        'uom' => 'kg',
        'current_price' => 20,
    ]);

    $codes = Material::orderBy('id')->pluck('code')->all();

    expect($codes[0])->toBe('MAT-001')
        ->and($codes[1])->toBe('MAT-002');
});

test('storing a material requires a name, uom, and non-negative price', function () {
    $this->post(route('materials.store'), [
        'name' => '',
        'uom' => '',
        'current_price' => -5,
    ])->assertSessionHasErrors(['name', 'uom', 'current_price']);

    expect(Material::count())->toBe(0);
});

test('a material can be updated without changing its price', function () {
    $material = Material::factory()->create(['name' => 'Old Name', 'current_price' => 100.00]);
    $material->priceHistory()->create([
        'price' => 100.00,
        'effective_date' => today(),
        'reason' => 'Initial price',
    ]);

    $this->put(route('materials.update', $material), [
        'name' => 'New Name',
        'uom' => 'kg',
        'status' => 'inactive',
    ])->assertRedirect(route('materials.index'));

    $material->refresh();

    expect($material->name)->toBe('New Name')
        ->and($material->uom)->toBe('kg')
        ->and($material->status)->toBe('inactive')
        ->and($material->current_price)->toBe('100.00')
        ->and($material->priceHistory)->toHaveCount(1);
});

test('the old adjust price endpoint no longer exists', function () {
    $material = Material::factory()->create(['name' => 'Rebar', 'current_price' => 100.00]);

    $this->post("/materials/{$material->id}/prices", [
        'price' => 120.00,
        'effective_date' => today()->toDateString(),
        'reason' => 'Scrap metal price surge',
    ])->assertNotFound();
});

test('the index computes the change percentage from the last two prices', function () {
    $material = Material::factory()->create(['name' => 'Copper Cable', 'current_price' => 120.00]);
    $material->priceHistory()->create(['price' => 100.00, 'effective_date' => today()->subMonth(), 'reason' => 'Previous']);
    $material->priceHistory()->create(['price' => 120.00, 'effective_date' => today(), 'reason' => 'Latest']);

    $this->get(route('materials.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('materials.0.change_pct', 20));
});

test('removing a material preserves its price history', function () {
    $material = Material::factory()->create(['name' => 'Blocks']);
    $material->priceHistory()->create([
        'price' => 4.20,
        'effective_date' => today(),
        'reason' => 'Initial price',
    ]);

    $this->delete(route('materials.destroy', $material))->assertRedirect(route('materials.index'));

    $this->assertSoftDeleted('materials', ['id' => $material->id]);
    expect(MaterialPrice::where('material_id', $material->id)->count())->toBe(1);
});
