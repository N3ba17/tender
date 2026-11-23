<?php

use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Support\CodeGenerator;
use App\Support\EquipmentCosting;

test('codes continue the highest existing sequence and preserve width', function () {
    Material::factory()->create(['code' => 'MAT-007']);
    Material::factory()->create(['code' => 'MAT-012']);

    expect(CodeGenerator::next('MAT', new Material))->toBe('MAT-013');
});

test('codes start at 001 when no matching codes exist', function () {
    expect(CodeGenerator::next('EQP', new Equipment))->toBe('EQP-001')
        ->and(CodeGenerator::next('LBR', new Labor))->toBe('LBR-001');
});

test('non-matching codes are ignored and the sequence continues', function () {
    Material::factory()->create(['code' => 'MAT-003']);
    Material::factory()->create(['code' => 'MAT-SPECIAL']);

    expect(CodeGenerator::next('MAT', new Material))->toBe('MAT-004');
});

test('operating cost per hour sums fuel and maintenance only', function () {
    expect(EquipmentCosting::operatingCostPerHour(20.0, 8.0))->toBe(28.0)
        ->and(EquipmentCosting::operatingCostPerHour(null, null))->toBe(0.0)
        ->and(EquipmentCosting::operatingCostPerHour(15.5, 4.25))->toBe(19.75);
});
