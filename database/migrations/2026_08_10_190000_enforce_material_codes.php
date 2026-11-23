<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Make material codes required and backfill any existing rows.
     */
    public function up(): void
    {
        Schema::table('materials', function (Blueprint $table) {
            $table->string('code', 30)->nullable(false)->default('')->change();
        });

        $prefix = 'MAT';
        $pattern = $prefix.'-%';

        $this->backfillExistingCodes($prefix, $pattern);

        Schema::table('materials', function (Blueprint $table) {
            $table->string('code', 30)->nullable(false)->default(null)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('materials', function (Blueprint $table) {
            $table->string('code', 30)->nullable()->default(null)->change();
        });
    }

    /**
     * Assign sequential codes to rows that do not already follow the pattern.
     */
    private function backfillExistingCodes(string $prefix, string $pattern): void
    {
        $highest = (int) DB::table('materials')
            ->where('code', 'LIKE', $pattern)
            ->pluck('code')
            ->map(fn (string $code): int => (int) substr($code, strlen($prefix) + 1))
            ->max() ?? 0;

        $rows = DB::table('materials')
            ->where(function ($query) use ($pattern): void {
                $query->whereNull('code')->orWhere('code', '=', '')->orWhere('code', 'NOT LIKE', $pattern);
            })
            ->orderBy('id')
            ->get(['id']);

        foreach ($rows as $index => $row) {
            $sequence = $highest + $index + 1;

            DB::table('materials')
                ->where('id', $row->id)
                ->update(['code' => $prefix.'-'.str_pad((string) $sequence, 3, '0', STR_PAD_LEFT)]);
        }
    }
};
