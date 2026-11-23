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
        Schema::table('materials', function (Blueprint $table) {
            $table->string('code', 30)->nullable()->unique()->after('name');
            $table->string('category', 100)->nullable()->index()->after('code');
            $table->string('supplier', 255)->nullable()->after('category');
            $table->unsignedSmallInteger('lead_time_days')->nullable()->after('supplier');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('materials', function (Blueprint $table) {
            $table->dropColumn(['code', 'category', 'supplier', 'lead_time_days']);
        });
    }
};
