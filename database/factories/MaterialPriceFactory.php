<?php

namespace Database\Factories;

use App\Models\Material;
use App\Models\MaterialPrice;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MaterialPrice>
 */
class MaterialPriceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'material_id' => Material::factory(),
            'price' => $this->faker->randomFloat(2, 5, 2000),
            'effective_date' => $this->faker->date(),
            'reason' => $this->faker->sentence(),
            'user_id' => User::factory(),
        ];
    }
}
