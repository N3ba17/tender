<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('production_resources', function (Blueprint $table) {
            $table->unsignedSmallInteger('no_of_labor')->nullable()->default(1)->after('utilization_factor');
        });

        DB::table('production_resources')
            ->where('resource_type', '!=', 'labor')
            ->update(['no_of_labor' => null]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('production_resources', function (Blueprint $table) {
            $table->dropColumn('no_of_labor');
        });
    }
};
