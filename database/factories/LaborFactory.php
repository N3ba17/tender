<?php

namespace Database\Factories;

use App\Models\Labor;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Labor>
 */
class LaborFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => $this->faker->unique()->words(3, true),
            'code' => 'LBR-'.$this->faker->unique()->numberBetween(1000, 9999),
            'category' => $this->faker->randomElement([
                'Masonry & Plastering',
                'Concrete & Formwork',
                'Steel Fixing & Welding',
                'Carpentry & Joinery',
                'MEP & Electrical',
                'Painting & Finishes',
                'General Labor',
            ]),
            'uom' => 'Hour',
            'current_rate' => $this->faker->randomFloat(2, 5, 60),
            'status' => 'active',
        ];
    }
}
