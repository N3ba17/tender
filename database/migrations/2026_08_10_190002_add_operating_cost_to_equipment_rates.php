<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Record operating costs (fuel & maintenance) on each rate entry so
     * cost changes are auditable alongside rate changes.
     */
    public function up(): void
    {
        Schema::table('equipment_rates', function (Blueprint $table) {
            $table->decimal('fuel_rate_per_hour', 12, 2)->nullable();
            $table->decimal('maintenance_rate_per_hour', 12, 2)->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('equipment_rates', function (Blueprint $table) {
            $table->dropColumn(['fuel_rate_per_hour', 'maintenance_rate_per_hour']);
        });
    }
};
