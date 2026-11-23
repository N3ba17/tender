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
        Schema::create('productions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('uom', 20)->default('m³');
            $table->decimal('quantity', 14, 2)->default(1);
            $table->string('status', 20)->default('draft')->index();
            $table->decimal('job_overhead_pct', 5, 2)->default(10);
            $table->decimal('company_overhead_pct', 5, 2)->default(10);
            $table->decimal('contingency_pct', 5, 2)->default(5);
            $table->decimal('profit_pct', 5, 2)->default(10);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('productions');
    }
};
