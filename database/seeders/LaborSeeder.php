<?php

namespace Database\Seeders;

use App\Models\Labor;
use App\Support\CodeGenerator;
use Illuminate\Database\Seeder;

class LaborSeeder extends Seeder
{
    /**
     * Seed the labor rate master list with initial rate history.
     */
    public function run(): void
    {
        $labor = [
            ['name' => 'Skilled Masonry & Bricklaying Gang', 'category' => 'Masonry & Plastering', 'uom' => 'Hour', 'current_rate' => 38.00],
            ['name' => 'General Laborer', 'category' => 'General Labor', 'uom' => 'Hour', 'current_rate' => 18.00],
            ['name' => 'Carpenter (Formwork & Joinery)', 'category' => 'Carpentry & Formwork', 'uom' => 'Hour', 'current_rate' => 32.00],
            ['name' => 'Steel Fixer (Rebar)', 'category' => 'Steel Fixing & Welding', 'uom' => 'Hour', 'current_rate' => 34.00],
            ['name' => 'Welder (Certified)', 'category' => 'Steel Fixing & Welding', 'uom' => 'Hour', 'current_rate' => 40.00],
            ['name' => 'Electrician (Qualified)', 'category' => 'MEP & Electrical', 'uom' => 'Hour', 'current_rate' => 36.00],
            ['name' => 'Plumber (Qualified)', 'category' => 'MEP & Electrical', 'uom' => 'Hour', 'current_rate' => 35.00],
            ['name' => 'Concrete Finisher', 'category' => 'Concrete & Formwork', 'uom' => 'Hour', 'current_rate' => 28.00],
            ['name' => 'Painter / Decorator', 'category' => 'Painting & Finishes', 'uom' => 'Hour', 'current_rate' => 26.00],
            ['name' => 'Site Foreman', 'category' => 'General Labor', 'uom' => 'Month', 'current_rate' => 2400.00],
        ];

        foreach ($labor as $item) {
            $item['code'] = CodeGenerator::next('LBR', new Labor);

            Labor::create($item)->rateHistory()->create([
                'rate' => $item['current_rate'],
                'effective_date' => today(),
                'reason' => 'Initial rate on seeding',
            ]);
        }
    }
}
