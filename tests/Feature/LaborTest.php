<?php

use App\Models\Labor;
use App\Models\LaborRate;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('guests are redirected to the login page', function () {
    auth()->logout();

    $this->get(route('labor.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the labor list', function () {
    $labor = Labor::factory()->create(['name' => 'Skilled Mason']);

    $this->get(route('labor.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('labor')
            ->has('labor', 1)
            ->where('labor.0.name', 'Skilled Mason')
            ->where('labor.0.code', $labor->code));
});

test('authenticated users can view a single labor detail page', function () {
    $labor = Labor::factory()->create(['name' => 'Rebar Fixer', 'current_rate' => 150.00]);
    $labor->rateHistory()->create([
        'rate' => 120.00,
        'effective_date' => today()->subMonth(),
        'reason' => 'Previous rate',
    ]);
    $labor->rateHistory()->create([
        'rate' => 150.00,
        'effective_date' => today(),
        'reason' => 'Market adjustment',
    ]);

    $this->get(route('labor.show', $labor))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('labor/show')
            ->where('labor.id', $labor->id)
            ->where('labor.name', 'Rebar Fixer')
            ->where('labor.change_pct', 25)
            ->has('labor.rate_history', 2)
            ->where('labor.rate_history.0.rate', 150));
});

test('a labor role can be deleted from the show page', function () {
    $labor = Labor::factory()->create(['name' => 'Concrete Finisher']);

    $this->delete(route('labor.destroy', $labor))->assertRedirect(route('labor.index'));

    $this->assertSoftDeleted('labor', ['id' => $labor->id]);
});

test('a new labor role is created with its initial rate history entry', function () {
    $response = $this->post(route('labor.store'), [
        'name' => 'Crane Operator',
        'uom' => 'Hour',
        'current_rate' => 45.00,
        'category' => 'General Labor',
    ]);

    $response->assertRedirect(route('labor.index'));

    $labor = Labor::where('name', 'Crane Operator')->firstOrFail();

    expect($labor->code)->toMatch('/^LBR-\d+$/')
        ->and($labor->current_rate)->toBe('45.00')
        ->and($labor->status)->toBe('active')
        ->and($labor->rateHistory)->toHaveCount(1)
        ->and($labor->rateHistory->first()->rate)->toBe('45.00')
        ->and($labor->rateHistory->first()->user_id)->toBe($this->user->id);
});

test('labor codes are auto-generated and sequential', function () {
    $this->post(route('labor.store'), [
        'name' => 'First Role',
        'uom' => 'Hour',
        'current_rate' => 10,
    ]);
    $this->post(route('labor.store'), [
        'name' => 'Second Role',
        'uom' => 'Hour',
        'current_rate' => 20,
    ]);

    $codes = Labor::orderBy('id')->pluck('code')->all();

    expect($codes[0])->toBe('LBR-001')
        ->and($codes[1])->toBe('LBR-002');
});

test('storing a labor role requires a name, uom, and non-negative rate', function () {
    $this->post(route('labor.store'), [
        'name' => '',
        'uom' => '',
        'current_rate' => -5,
    ])->assertSessionHasErrors(['name', 'uom', 'current_rate']);

    expect(Labor::count())->toBe(0);
});

test('a labor role can be updated without changing its rate', function () {
    $labor = Labor::factory()->create(['name' => 'Old Role', 'current_rate' => 100.00]);
    $labor->rateHistory()->create([
        'rate' => 100.00,
        'effective_date' => today(),
        'reason' => 'Initial rate',
    ]);

    $this->put(route('labor.update', $labor), [
        'name' => 'New Role',
        'uom' => 'Day',
        'status' => 'inactive',
    ])->assertRedirect(route('labor.index'));

    $labor->refresh();

    expect($labor->name)->toBe('New Role')
        ->and($labor->uom)->toBe('Day')
        ->and($labor->status)->toBe('inactive')
        ->and($labor->current_rate)->toBe('100.00')
        ->and($labor->rateHistory)->toHaveCount(1);
});

test('the old adjust rate endpoint no longer exists', function () {
    $labor = Labor::factory()->create(['name' => 'Mason', 'current_rate' => 100.00]);

    $this->post("/labor/{$labor->id}/rates", [
        'rate' => 120.00,
        'effective_date' => today()->toDateString(),
        'reason' => 'Union wage increase',
    ])->assertNotFound();
});

test('the old bulk adjust endpoint no longer exists', function () {
    $this->post('/labor/bulk-adjust', [
        'percentage' => 10,
        'effective_date' => today()->toDateString(),
        'reason' => 'Annual review',
    ])->assertStatus(405);
});

test('the index computes the change percentage from the last two rates', function () {
    $labor = Labor::factory()->create(['name' => 'Welder', 'current_rate' => 120.00]);
    $labor->rateHistory()->create(['rate' => 100.00, 'effective_date' => today()->subMonth(), 'reason' => 'Previous']);
    $labor->rateHistory()->create(['rate' => 120.00, 'effective_date' => today(), 'reason' => 'Latest']);

    $this->get(route('labor.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('labor.0.change_pct', 20));
});

test('removing a labor role preserves its rate history', function () {
    $labor = Labor::factory()->create(['name' => 'Carpenter']);
    $labor->rateHistory()->create([
        'rate' => 28.00,
        'effective_date' => today(),
        'reason' => 'Initial rate',
    ]);

    $this->delete(route('labor.destroy', $labor))->assertRedirect(route('labor.index'));

    $this->assertSoftDeleted('labor', ['id' => $labor->id]);
    expect(LaborRate::where('labor_id', $labor->id)->count())->toBe(1);
});
