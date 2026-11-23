<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('equipment', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code', 30)->nullable()->unique();
            $table->string('category', 100)->nullable()->index();
            $table->string('brand_model', 255)->nullable();
            $table->string('serial_number', 100)->nullable();
            $table->string('plate_number', 50)->nullable();
            $table->string('capacity', 100)->nullable();
            $table->string('ownership_type', 20)->default('rented')->index();
            $table->string('uom', 20)->default('Hour');
            $table->string('status', 20)->default('active')->index();

            // Rented equipment
            $table->decimal('rental_rate', 14, 2)->nullable();
            $table->string('lessor', 255)->nullable();

            // Owned equipment (straight-line depreciation)
            $table->decimal('purchase_cost', 14, 2)->nullable();
            $table->date('purchase_date')->nullable();
            $table->decimal('salvage_value', 14, 2)->default(0);
            $table->unsignedSmallInteger('useful_life_years')->nullable();
            $table->unsignedInteger('annual_working_hours')->default(2000);

            // Operating cost (per hour), applies to both types
            $table->decimal('fuel_rate_per_hour', 12, 2)->nullable();
            $table->decimal('maintenance_rate_per_hour', 12, 2)->nullable();
            $table->decimal('operator_rate_per_hour', 12, 2)->nullable();

            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('equipment');
    }
};
