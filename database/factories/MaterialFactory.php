<?php

namespace Database\Factories;

use App\Models\Material;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Material>
 */
class MaterialFactory extends Factory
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
            'code' => 'MAT-'.$this->faker->unique()->numberBetween(1000, 9999),
            'category' => $this->faker->randomElement([
                'Concrete & Cement',
                'Aggregates & Sand',
                'Steel & Metalwork',
                'Masonry & Blocks',
                'Timber & Formwork',
                'MEP & Electrical',
                'Waterproofing & Finishes',
            ]),
            'supplier' => $this->faker->company(),
            'lead_time_days' => $this->faker->numberBetween(1, 60),
            'uom' => $this->faker->randomElement(['m³', 'm²', 'm', 'kg', 'Tonne', 'pcs', 'Litre', 'Bag']),
            'current_price' => $this->faker->randomFloat(2, 5, 2000),
            'status' => 'active',
        ];
    }
}
