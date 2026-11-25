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
        Schema::table('productions', function (Blueprint $table) {
            $table->string('type', 20)->default('product');
            $table->string('firm_name', 255)->nullable();
            $table->string('grade', 50)->nullable();
            $table->string('cement_type', 30)->nullable();
            $table->unsignedBigInteger('cement_brand_material_id')->nullable();
            $table->string('cement_brand', 255)->nullable();
            $table->unsignedInteger('trial_no')->nullable();
            $table->unsignedSmallInteger('designation_year')->nullable();
            $table->unsignedBigInteger('approved_by')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->decimal('target_strength_mpa', 6, 2)->nullable();
            $table->decimal('slump_mm', 6, 1)->nullable();
            $table->decimal('wc_ratio', 5, 3)->nullable();
            $table->decimal('max_wc_ratio', 5, 3)->nullable();
            $table->decimal('density_kg_m3', 8, 2)->nullable();
            $table->decimal('batch_volume', 8, 3)->nullable();

            // Standalone indexes: never chained after constrained(), which
            // silently drops them (see .ai/rules/controllers.md).
            $table->index('type');
            $table->index('grade');
            $table->index('trial_no');
            $table->index('designation_year');
        });

        Schema::table('productions', function (Blueprint $table) {
            $table->foreign('cement_brand_material_id')
                ->references('id')->on('materials')->nullOnDelete();
            $table->foreign('approved_by')
                ->references('id')->on('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('productions', function (Blueprint $table) {
            $table->dropForeign(['approved_by']);
            $table->dropForeign(['cement_brand_material_id']);
            $table->dropIndex(['type']);
            $table->dropIndex(['grade']);
            $table->dropIndex(['trial_no']);
            $table->dropIndex(['designation_year']);
            $table->dropColumn([
                'type',
                'firm_name',
                'grade',
                'cement_type',
                'cement_brand_material_id',
                'cement_brand',
                'trial_no',
                'designation_year',
                'approved_by',
                'approved_at',
                'target_strength_mpa',
                'slump_mm',
                'wc_ratio',
                'max_wc_ratio',
                'density_kg_m3',
                'batch_volume',
            ]);
        });
    }
};
