<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('price_adjustment_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('request_id')->constrained('price_adjustment_requests')->cascadeOnDelete();
            $table->string('resource_type', 20)->index();
            $table->unsignedBigInteger('resource_id');
            $table->decimal('current_price', 14, 2);
            $table->decimal('proposed_price', 14, 2);
            $table->string('reason', 255);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('price_adjustment_items');
    }
};
