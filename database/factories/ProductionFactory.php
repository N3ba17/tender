<?php

namespace Database\Factories;

use App\Models\Production;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Production>
 */
class ProductionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => 'PRD-'.$this->faker->unique()->numberBetween(1000, 9999),
            'name' => $this->faker->words(4, true),
            'description' => $this->faker->sentence(),
            'uom' => 'm³',
            'quantity' => 1,
            'status' => 'draft',
            'job_overhead_pct' => 10,
            'company_overhead_pct' => 10,
            'contingency_pct' => 5,
            'profit_pct' => 10,
        ];
    }
}
