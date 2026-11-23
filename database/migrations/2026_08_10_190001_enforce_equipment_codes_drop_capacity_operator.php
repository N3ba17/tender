<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Make equipment codes required, backfill existing rows, and drop
     * capacity and operator cost (labor will move to its own module).
     */
    public function up(): void
    {
        Schema::table('equipment', function (Blueprint $table) {
            $table->string('code', 30)->nullable(false)->default('')->change();
        });

        $prefix = 'EQP';
        $pattern = $prefix.'-%';

        $this->backfillExistingCodes($prefix, $pattern);

        Schema::table('equipment', function (Blueprint $table) {
            $table->string('code', 30)->nullable(false)->default(null)->change();
            $table->dropColumn(['capacity', 'operator_rate_per_hour']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('equipment', function (Blueprint $table) {
            $table->string('code', 30)->nullable()->default(null)->change();
            $table->string('capacity', 100)->nullable()->after('plate_number');
            $table->decimal('operator_rate_per_hour', 12, 2)->nullable()->after('maintenance_rate_per_hour');
        });
    }

    /**
     * Assign sequential codes to rows that do not already follow the pattern.
     */
    private function backfillExistingCodes(string $prefix, string $pattern): void
    {
        $highest = (int) DB::table('equipment')
            ->where('code', 'LIKE', $pattern)
            ->pluck('code')
            ->map(fn (string $code): int => (int) substr($code, strlen($prefix) + 1))
            ->max() ?? 0;

        $rows = DB::table('equipment')
            ->where(function ($query) use ($pattern): void {
                $query->whereNull('code')->orWhere('code', '=', '')->orWhere('code', 'NOT LIKE', $pattern);
            })
            ->orderBy('id')
            ->get(['id']);

        foreach ($rows as $index => $row) {
            $sequence = $highest + $index + 1;

            DB::table('equipment')
                ->where('id', $row->id)
                ->update(['code' => $prefix.'-'.str_pad((string) $sequence, 3, '0', STR_PAD_LEFT)]);
        }
    }
};
