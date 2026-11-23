<?php

namespace Database\Seeders;

use App\Models\Material;
use App\Support\CodeGenerator;
use Illuminate\Database\Seeder;

class MaterialSeeder extends Seeder
{
    /**
     * Seed the raw material master list with initial price history.
     */
    public function run(): void
    {
        $materials = [
            ['name' => 'Ordinary Portland Cement (OPC) 42.5N', 'category' => 'Concrete & Cement', 'supplier' => 'Dangote Cement', 'lead_time_days' => 3, 'uom' => 'Bag', 'current_price' => 12.50],
            ['name' => 'High Yield Deformed Rebar B500B (12mm-25mm)', 'category' => 'Steel & Metalwork', 'supplier' => 'ArcelorMittal Direct', 'lead_time_days' => 14, 'uom' => 'Tonne', 'current_price' => 1150.00],
            ['name' => 'Ready-Mix Concrete Grade C30/37', 'category' => 'Concrete & Cement', 'supplier' => 'Cemex Building Supplies', 'lead_time_days' => 2, 'uom' => 'm³', 'current_price' => 185.00],
            ['name' => 'Sharp River Sand (Washed)', 'category' => 'Aggregates & Sand', 'supplier' => 'Coastal Aggregates Ltd', 'lead_time_days' => 5, 'uom' => 'm³', 'current_price' => 28.00],
            ['name' => 'Crushed Granite Aggregate 20mm', 'category' => 'Aggregates & Sand', 'supplier' => 'Coastal Aggregates Ltd', 'lead_time_days' => 5, 'uom' => 'm³', 'current_price' => 42.00],
            ['name' => 'Common Building Bricks (Class A)', 'category' => 'Masonry & Blocks', 'supplier' => 'KilnCraft Brickworks', 'lead_time_days' => 7, 'uom' => 'pcs', 'current_price' => 0.85],
            ['name' => 'Hollow Concrete Blocks 390x190x190mm', 'category' => 'Masonry & Blocks', 'supplier' => 'KilnCraft Brickworks', 'lead_time_days' => 7, 'uom' => 'pcs', 'current_price' => 4.20],
            ['name' => 'Structural Timber (Treated) 50x100mm', 'category' => 'Timber & Formwork', 'supplier' => 'Timberland Merchants', 'lead_time_days' => 10, 'uom' => 'm', 'current_price' => 3.60],
            ['name' => 'Armored Copper Cable 4x16mm² XLPE', 'category' => 'MEP & Electrical', 'supplier' => 'Prysmian Cable Systems', 'lead_time_days' => 7, 'uom' => 'm', 'current_price' => 42.50],
            ['name' => 'Bituminous Damp Proof Course 250g', 'category' => 'Waterproofing & Finishes', 'supplier' => 'Gulf Dampseal Co', 'lead_time_days' => 4, 'uom' => 'm²', 'current_price' => 6.75],
        ];

        foreach ($materials as $material) {
            $material['code'] = CodeGenerator::next('MAT', new Material);

            Material::create($material)->priceHistory()->create([
                'price' => $material['current_price'],
                'effective_date' => today(),
                'reason' => 'Initial price on seeding',
            ]);
        }
    }
}
