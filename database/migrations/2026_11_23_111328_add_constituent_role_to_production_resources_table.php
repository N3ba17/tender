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
        Schema::table('production_resources', function (Blueprint $table) {
            $table->string('constituent_role', 20)->nullable();

            $table->index(['production_id', 'constituent_role']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('production_resources', function (Blueprint $table) {
            $table->dropIndex(['production_id', 'constituent_role']);
            $table->dropColumn('constituent_role');
        });
    }
};
