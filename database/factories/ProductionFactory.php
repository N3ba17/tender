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

    /**
     * A mix design carries every mandatory register field so tests never
     * have to repeat them.
     */
    public function mixDesign(): static
    {
        return $this->state(fn (array $attributes): array => [
            'type' => 'mix_design',
            'code' => 'MIX-'.$this->faker->unique()->numberBetween(1000, 9999),
            'firm_name' => $this->faker->company(),
            'grade' => 'C30/37',
            'cement_type' => 'OPC',
            'trial_no' => $this->faker->numberBetween(1, 50),
            'designation_year' => 2026,
            'target_strength_mpa' => 30,
            'wc_ratio' => 0.5,
        ]);
    }
}
