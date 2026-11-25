<?php

use App\Models\Material;
use App\Models\Production;
use App\Models\User;
use App\Support\MixDesign;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

/**
 * Full store payload for a mix design. Every register field is mandatory,
 * so tests only override what they are actually exercising.
 *
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function mixDesignPayload(array $overrides = []): array
{
    $brand = Material::factory()->create([
        'name' => 'Dangote OPC 42.5N',
        'uom' => 'Bag',
    ]);

    return array_merge([
        'type' => 'mix_design',
        'name' => 'C30/37 Design Mix',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'firm_name' => 'Blue Nile Batching Plant',
        'grade' => 'C30/37',
        'cement_type' => 'OPC',
        'cement_brand_material_id' => $brand->id,
        'trial_no' => 7,
        'designation_year' => 2026,
        'target_strength_mpa' => 30,
        'slump_mm' => 100,
        'wc_ratio' => 0.5,
        'max_wc_ratio' => 0.55,
        'density_kg_m3' => 2210,
        'batch_volume' => 0.5,
        'resources' => [],
    ], $overrides);
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function productPayload(array $overrides = []): array
{
    return array_merge([
        'name' => 'Cast 200mm RC raft slab',
        'uom' => 'm³',
        'quantity' => 1,
        'job_overhead_pct' => 0,
        'company_overhead_pct' => 0,
        'contingency_pct' => 0,
        'profit_pct' => 0,
        'resources' => [],
    ], $overrides);
}

/**
 * A mix design with four tagged constituents: 380 kg cement, 190 L water,
 * 650 kg sand and 1180 kg stone — 2210 kg of mass and a 0.500 w/c ratio.
 *
 * @param  array<string, mixed>  $mixOverrides
 */
function makeMixDesignWithConstituents(array $mixOverrides = []): Production
{
    $mix = Production::factory()->mixDesign()->create($mixOverrides);

    $constituents = [
        ['name' => 'Cement', 'uom' => 'kg', 'price' => 0.12, 'role' => 'cement', 'qty' => 380],
        ['name' => 'Water', 'uom' => 'Litre', 'price' => 0.01, 'role' => 'water', 'qty' => 190],
        ['name' => 'Sand', 'uom' => 'kg', 'price' => 0.02, 'role' => 'fine_aggregate', 'qty' => 650],
        ['name' => 'Stone', 'uom' => 'kg', 'price' => 0.015, 'role' => 'coarse_aggregate', 'qty' => 1180],
    ];

    foreach ($constituents as $index => $spec) {
        $material = Material::factory()->create([
            'name' => $spec['name'],
            'uom' => $spec['uom'],
            'current_price' => $spec['price'],
        ]);

        $mix->resources()->create([
            'resource_type' => 'material',
            'resource_id' => $material->id,
            'code' => $material->code,
            'name' => $material->name,
            'uom' => $material->uom,
            'quantity_per_unit' => $spec['qty'],
            'rate' => $spec['price'],
            'waste_pct' => 0,
            'constituent_role' => $spec['role'],
            'sort_order' => $index,
        ]);
    }

    return $mix->fresh('resources');
}

/**
 * @return array<int, string>
 */
function warningCodes(Production $mix): array
{
    return array_column(MixDesign::analysis($mix)['warnings'], 'code');
}

test('a mix design is created with its register fields and an auto-generated MIX code', function () {
    $cement = Material::factory()->create([
        'name' => 'Cement',
        'uom' => 'kg',
        'current_price' => 0.12,
    ]);

    $response = $this->post(route('productions.store'), mixDesignPayload([
        'resources' => [
            [
                'resource_type' => 'material',
                'resource_id' => $cement->id,
                'quantity_per_unit' => 380,
                'waste_pct' => 0,
                'constituent_role' => 'cement',
            ],
        ],
    ]));

    $mix = Production::where('name', 'C30/37 Design Mix')->firstOrFail();

    $response->assertRedirect(route('productions.show', $mix));

    expect($mix->code)->toBe('MIX-001')
        ->and($mix->type)->toBe('mix_design')
        ->and($mix->firm_name)->toBe('Blue Nile Batching Plant')
        ->and($mix->grade)->toBe('C30/37')
        ->and($mix->cement_type)->toBe('OPC')
        ->and($mix->cement_brand)->toBe('Dangote OPC 42.5N')
        ->and((int) $mix->trial_no)->toBe(7)
        ->and((int) $mix->designation_year)->toBe(2026)
        ->and($mix->target_strength_mpa)->toBe('30.00')
        ->and($mix->slump_mm)->toBe('100.0')
        ->and($mix->wc_ratio)->toBe('0.500')
        ->and($mix->max_wc_ratio)->toBe('0.550')
        ->and($mix->density_kg_m3)->toBe('2210.00')
        ->and($mix->batch_volume)->toBe('0.500');
});

test('creating a mix design does not disturb the product code sequence', function () {
    $this->post(route('productions.store'), productPayload(['name' => 'First product']));
    $this->post(route('productions.store'), mixDesignPayload(['name' => 'First mix']));
    $this->post(route('productions.store'), productPayload(['name' => 'Second product']));

    $codes = Production::orderBy('id')->pluck('code')->all();

    expect($codes)->toBe(['PRD-001', 'MIX-001', 'PRD-002']);
});

test('register fields are required for mix designs but optional for products', function () {
    $this->post(route('productions.store'), mixDesignPayload([
        'firm_name' => null,
        'grade' => null,
        'cement_type' => null,
        'cement_brand_material_id' => null,
        'trial_no' => null,
        'designation_year' => null,
    ]))->assertSessionHasErrors([
        'firm_name',
        'grade',
        'cement_type',
        'cement_brand_material_id',
        'trial_no',
        'designation_year',
    ]);

    expect(Production::count())->toBe(0);

    $this->post(route('productions.store'), productPayload())
        ->assertRedirect();

    expect(Production::count())->toBe(1);
});

test('the cement brand material name is snapshotted onto the mix design', function () {
    $brand = Material::factory()->create(['name' => 'Dangote OPC 42.5N']);

    $this->post(route('productions.store'), mixDesignPayload([
        'cement_brand_material_id' => $brand->id,
    ]));

    $mix = Production::where('type', 'mix_design')->firstOrFail();

    expect($mix->cement_brand)->toBe('Dangote OPC 42.5N');

    $brand->delete();

    expect($mix->fresh()->cement_brand)->toBe('Dangote OPC 42.5N');
});

test('constituent roles are stored on mix material lines and stay null on product lines', function () {
    $cement = Material::factory()->create(['uom' => 'kg', 'current_price' => 10]);

    $this->post(route('productions.store'), mixDesignPayload([
        'resources' => [
            [
                'resource_type' => 'material',
                'resource_id' => $cement->id,
                'quantity_per_unit' => 380,
                'waste_pct' => 0,
                'constituent_role' => 'cement',
            ],
        ],
    ]));

    $this->post(route('productions.store'), productPayload([
        'resources' => [
            [
                'resource_type' => 'material',
                'resource_id' => $cement->id,
                'quantity_per_unit' => 1,
                'waste_pct' => 0,
            ],
        ],
    ]));

    $mixLine = Production::where('type', 'mix_design')->firstOrFail()->resources->first();
    $productLine = Production::where('type', 'product')->firstOrFail()->resources->first();

    expect($mixLine->constituent_role)->toBe('cement')
        ->and($productLine->constituent_role)->toBeNull();
});

test('the index can be filtered to mix designs only', function () {
    Production::factory()->create(['name' => 'Plain product']);
    Production::factory()->mixDesign()->create(['name' => 'Mixed one']);

    $this->get(route('productions.index', ['type' => 'mix_design']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('productions')
            ->where('type', 'mix_design')
            ->has('productions', 1)
            ->where('productions.0.name', 'Mixed one')
            ->where('productions.0.firm_name', fn ($value) => $value !== null)
            ->has('productions.0.mix.constituents'));
});

test('a mix design can be used as a sub-production line of a product', function () {
    $cement = Material::factory()->create([
        'name' => 'Cement',
        'uom' => 'kg',
        'current_price' => 100,
    ]);

    $this->post(route('productions.store'), mixDesignPayload([
        'resources' => [
            [
                'resource_type' => 'material',
                'resource_id' => $cement->id,
                'quantity_per_unit' => 1,
                'waste_pct' => 0,
                'constituent_role' => 'cement',
            ],
        ],
    ]));

    $mix = Production::where('type', 'mix_design')->firstOrFail();

    $this->post(route('productions.store'), productPayload([
        'name' => 'Concrete item',
        'resources' => [
            [
                'resource_type' => 'production',
                'resource_id' => $mix->id,
                'quantity_per_unit' => 1,
                'waste_pct' => 0,
            ],
        ],
    ]));

    $product = Production::where('name', 'Concrete item')->firstOrFail();

    $this->get(route('productions.show', $product))
        ->assertInertia(fn (Assert $page) => $page
            ->where('production.groups.production', 100)
            ->where('production.unit_rate', 100));
});

test('designating a mix design stamps the approver and time', function () {
    $mix = Production::factory()->mixDesign()->create();

    $this->post(route('productions.approve', $mix))
        ->assertRedirect(route('productions.show', $mix));

    $mix->refresh();

    expect($mix->approved_by)->toBe($this->user->id)
        ->and($mix->approved_at)->not->toBeNull();
});

test('a mix design can only be designated once', function () {
    $mix = Production::factory()->mixDesign()->create();

    $this->post(route('productions.approve', $mix));

    $other = User::factory()->create();
    $mix->fresh()->update(['approved_by' => $other->id]);

    $this->post(route('productions.approve', $mix));

    expect($mix->fresh()->approved_by)->toBe($other->id);
});

test('products cannot be designated', function () {
    $product = Production::factory()->create();

    $this->post(route('productions.approve', $product));

    $product->refresh();

    expect($product->approved_at)->toBeNull()
        ->and($product->approved_by)->toBeNull();
});

test('derived proportions sum to one hundred percent', function () {
    $mix = makeMixDesignWithConstituents();

    $constituents = MixDesign::analysis($mix)['constituents'];

    expect($constituents)->toHaveCount(4);

    $totalPct = array_sum(array_column($constituents, 'pct'));

    expect(round($totalPct, 2))->toBe(100.0)
        ->and($constituents[0]['role'])->toBe('cement')
        ->and($constituents[1]['role'])->toBe('water')
        ->and($constituents[2]['role'])->toBe('fine_aggregate')
        ->and($constituents[3]['role'])->toBe('coarse_aggregate');
});

test('water to cement ratio and total mass come from the constituent roles', function () {
    $mix = makeMixDesignWithConstituents();

    $analysis = MixDesign::analysis($mix);

    expect($analysis['computed_wc_ratio'])->toBe(0.5)
        ->and($analysis['total_mass_kg'])->toBe(2210.0);
});

test('spec warnings fire for water cement ratio, strength and density', function () {
    $tooRich = makeMixDesignWithConstituents(['max_wc_ratio' => 0.4]);
    expect(warningCodes($tooRich))->toContain('wc_over_max');

    $tooWeak = makeMixDesignWithConstituents(['target_strength_mpa' => 25]);
    expect(warningCodes($tooWeak))->toContain('strength_below_grade');

    $tooLight = makeMixDesignWithConstituents(['density_kg_m3' => 2400]);
    expect(warningCodes($tooLight))->toContain('mass_density_mismatch');

    $incomplete = makeMixDesignWithConstituents(['target_strength_mpa' => null]);
    expect(warningCodes($incomplete))->toContain('spec_incomplete');
});

test('a conforming mix design raises no warnings', function () {
    $mix = makeMixDesignWithConstituents([
        'max_wc_ratio' => 0.55,
        'density_kg_m3' => 2210,
        'target_strength_mpa' => 30,
        'wc_ratio' => 0.5,
        'quantity' => 1,
    ]);

    expect(warningCodes($mix))->toBe([]);
});

test('batch quantities scale linearly and batches round up', function () {
    $mix = makeMixDesignWithConstituents(['batch_volume' => 0.5]);

    $analysis = MixDesign::analysis($mix);
    $scaled = MixDesign::batchQuantities($analysis['constituents'], 2.5);

    $cement = collect($scaled)->firstWhere('role', 'cement');

    expect($cement['batch_quantity'])->toBe(950.0)
        ->and(MixDesign::batchCount($mix, 12.5))->toBe(25)
        ->and(MixDesign::batchCount($mix, 0.1))->toBe(1)
        ->and(MixDesign::batchCount($mix, 0))->toBeNull();
});

test('the show page exposes the mix analysis for the report panels', function () {
    $mix = makeMixDesignWithConstituents();

    $this->get(route('productions.show', $mix))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('productions/show')
            ->where('production.type', 'mix_design')
            ->where('production.mix.total_mass_kg', 2210)
            ->where('production.mix.computed_wc_ratio', 0.5)
            ->has('production.mix.constituents', 4)
            ->has('production.mix.warnings', 0));
});
