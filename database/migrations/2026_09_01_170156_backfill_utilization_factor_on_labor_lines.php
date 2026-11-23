<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('production_resources')
            ->where('resource_type', 'labor')
            ->whereNull('utilization_factor')
            ->update([
                'utilization_factor' => DB::raw('quantity_per_unit'),
                'quantity_per_unit' => 1.00,
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('production_resources')
            ->where('resource_type', 'labor')
            ->whereNotNull('utilization_factor')
            ->update([
                'quantity_per_unit' => DB::raw('utilization_factor'),
                'utilization_factor' => null,
            ]);
    }
};
