<?php

namespace Database\Factories;

use App\Models\Production;
use App\Models\ProductionResource;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProductionResource>
 */
class ProductionResourceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'production_id' => Production::factory(),
            'resource_type' => 'material',
            'resource_id' => null,
            'code' => 'MAT-001',
            'name' => $this->faker->words(3, true),
            'uom' => 'm³',
            'quantity_per_unit' => $this->faker->randomFloat(2, 0.1, 5),
            'rate' => $this->faker->randomFloat(2, 5, 500),
            'waste_pct' => 5,
            'sort_order' => 0,
        ];
    }
}
