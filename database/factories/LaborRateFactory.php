<?php

namespace Database\Factories;

use App\Models\Labor;
use App\Models\LaborRate;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LaborRate>
 */
class LaborRateFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'labor_id' => Labor::factory(),
            'rate' => $this->faker->randomFloat(2, 5, 60),
            'effective_date' => $this->faker->date(),
            'reason' => $this->faker->sentence(),
            'user_id' => User::factory(),
        ];
    }
}
