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
        Schema::create('production_resources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('production_id')->constrained()->cascadeOnDelete()->index();
            $table->string('resource_type', 20);
            $table->unsignedBigInteger('resource_id')->nullable()->index();
            $table->string('code', 30)->nullable();
            $table->string('name');
            $table->string('uom', 20)->nullable();
            $table->decimal('quantity_per_unit', 14, 2);
            $table->decimal('rate', 14, 2);
            $table->decimal('waste_pct', 5, 2)->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('production_resources');
    }
};
