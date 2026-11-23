<?php

namespace Database\Factories;

use App\Models\Equipment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Equipment>
 */
class EquipmentFactory extends Factory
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
            'code' => 'EQP-'.$this->faker->unique()->numberBetween(1000, 9999),
            'category' => $this->faker->randomElement([
                'Earthmoving',
                'Lifting & Cranes',
                'Concrete & Paving',
                'Compaction',
                'Transport & Haulage',
                'Power & Tools',
            ]),
            'brand_model' => $this->faker->randomElement([
                'Caterpillar',
                'Komatsu',
                'Volvo CE',
                'Liebherr',
                'JCB',
                'Hitachi',
            ]),
            'serial_number' => strtoupper($this->faker->bothify('SN-####-????')),
            'plate_number' => strtoupper($this->faker->bothify('###-??-##')),
            'ownership_type' => 'rented',
            'uom' => 'Hour',
            'status' => 'active',
            'rental_rate' => $this->faker->randomFloat(2, 20, 500),
            'lessor' => $this->faker->company(),
            'fuel_rate_per_hour' => $this->faker->randomFloat(2, 2, 25),
            'maintenance_rate_per_hour' => $this->faker->randomFloat(2, 1, 15),
            'salvage_value' => 0,
            'annual_working_hours' => 2000,
        ];
    }

    public function owned(): static
    {
        return $this->state(fn (): array => [
            'ownership_type' => 'owned',
            'rental_rate' => null,
            'lessor' => null,
            'purchase_cost' => $this->faker->randomFloat(2, 50000, 2000000),
            'purchase_date' => $this->faker->dateTimeBetween('-10 years', '-1 year')->format('Y-m-d'),
            'salvage_value' => $this->faker->randomFloat(2, 5000, 100000),
            'useful_life_years' => $this->faker->numberBetween(5, 15),
        ]);
    }
}
