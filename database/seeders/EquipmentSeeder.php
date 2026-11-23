<?php

namespace Database\Seeders;

use App\Models\Equipment;
use App\Support\CodeGenerator;
use Illuminate\Database\Seeder;

class EquipmentSeeder extends Seeder
{
    /**
     * Seed the plant fleet with initial rate/cost history.
     */
    public function run(): void
    {
        $equipment = [
            [
                'name' => 'Hydraulic Excavator 20t', 'category' => 'Earthmoving', 'brand_model' => 'Caterpillar 320', 'serial_number' => 'SN-0021-KA', 'plate_number' => 'KDA 421X', 'ownership_type' => 'rented', 'uom' => 'Hour', 'rental_rate' => 85.00, 'lessor' => 'Crest Plant Hire', 'fuel_rate_per_hour' => 18.50, 'maintenance_rate_per_hour' => 6.50,
            ],
            [
                'name' => 'Wheel Loader 5t Bucket', 'category' => 'Earthmoving', 'brand_model' => 'Komatsu WA470', 'serial_number' => 'SN-1187-KO', 'plate_number' => 'KDB 720Y', 'ownership_type' => 'rented', 'uom' => 'Hour', 'rental_rate' => 70.00, 'lessor' => 'Crest Plant Hire', 'fuel_rate_per_hour' => 16.00, 'maintenance_rate_per_hour' => 5.50,
            ],
            [
                'name' => 'Tower Crane 50t', 'category' => 'Lifting & Cranes', 'brand_model' => 'Liebherr 130 EC-B', 'serial_number' => 'SN-5523-LI', 'ownership_type' => 'rented', 'uom' => 'Month', 'rental_rate' => 14500.00, 'lessor' => 'Skyward Cranes Ltd', 'fuel_rate_per_hour' => 8.00, 'maintenance_rate_per_hour' => 12.00,
            ],
            [
                'name' => 'Mobile Crane 35t', 'category' => 'Lifting & Cranes', 'brand_model' => 'Tadano GR-350', 'serial_number' => 'SN-7741-TA', 'plate_number' => 'KDC 118Z', 'ownership_type' => 'rented', 'uom' => 'Hour', 'rental_rate' => 120.00, 'lessor' => 'Skyward Cranes Ltd', 'fuel_rate_per_hour' => 14.00, 'maintenance_rate_per_hour' => 7.00,
            ],
            [
                'name' => 'Concrete Pump Truck', 'category' => 'Concrete & Paving', 'brand_model' => 'Schwing S 36 X', 'serial_number' => 'SN-8833-SC', 'plate_number' => 'KDE 334Q', 'ownership_type' => 'rented', 'uom' => 'Hour', 'rental_rate' => 150.00, 'lessor' => 'PourRight Equipment', 'fuel_rate_per_hour' => 20.00, 'maintenance_rate_per_hour' => 8.00,
            ],
            [
                'name' => 'Plate Compactor', 'category' => 'Compaction', 'brand_model' => 'Wacker Neuson DPU', 'serial_number' => 'SN-2209-WN', 'ownership_type' => 'owned', 'uom' => 'Hour', 'purchase_cost' => 8200.00, 'purchase_date' => '2022-03-14', 'salvage_value' => 800.00, 'useful_life_years' => 8, 'fuel_rate_per_hour' => 3.00, 'maintenance_rate_per_hour' => 1.20,
            ],
            [
                'name' => 'Dump Truck 15t', 'category' => 'Transport & Haulage', 'brand_model' => 'Volvo FMX', 'serial_number' => 'SN-6677-VO', 'plate_number' => 'KDF 551M', 'ownership_type' => 'owned', 'uom' => 'Hour', 'purchase_cost' => 185000.00, 'purchase_date' => '2020-09-01', 'salvage_value' => 35000.00, 'useful_life_years' => 10, 'fuel_rate_per_hour' => 22.00, 'maintenance_rate_per_hour' => 9.00,
            ],
            [
                'name' => 'Diesel Generator 100kVA', 'category' => 'Power & Tools', 'brand_model' => 'Perkins 1106', 'serial_number' => 'SN-9912-PE', 'ownership_type' => 'owned', 'uom' => 'Hour', 'purchase_cost' => 48000.00, 'purchase_date' => '2021-06-20', 'salvage_value' => 6000.00, 'useful_life_years' => 12, 'fuel_rate_per_hour' => 16.00, 'maintenance_rate_per_hour' => 3.50,
            ],
        ];

        foreach ($equipment as $item) {
            $item['code'] = CodeGenerator::next('EQP', new Equipment);

            $equipment = Equipment::create($item);

            if ($equipment->ownership_type === 'rented') {
                $equipment->rateHistory()->create([
                    'rate' => $equipment->rental_rate,
                    'fuel_rate_per_hour' => $equipment->fuel_rate_per_hour,
                    'maintenance_rate_per_hour' => $equipment->maintenance_rate_per_hour,
                    'effective_date' => today(),
                    'reason' => 'Initial rate on seeding',
                ]);
            }
        }
    }
}
