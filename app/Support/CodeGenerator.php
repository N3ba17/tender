<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class CodeGenerator
{
    /**
     * Generate the next sequential code for the given prefix.
     *
     * Codes are formatted as "{PREFIX}-{N}" (e.g. "MAT-001", "EQP-012"),
     * where N continues the highest number already used. The numeric
     * width mirrors the widest existing code so sequences stay aligned.
     *
     * Wrapped in a transaction to prevent race conditions when creating
     * multiple records concurrently.
     */
    public static function next(string $prefix, Model $model): string
    {
        return DB::transaction(function () use ($prefix, $model) {
            $table = $model->getTable();
            $pattern = $prefix.'-%';

            $codes = DB::table($table)
                ->where('code', 'LIKE', $pattern)
                ->lockForUpdate()
                ->pluck('code');

            $highest = 0;
            $width = 3;

            foreach ($codes as $code) {
                $number = (int) substr($code, strlen($prefix) + 1);
                $highest = max($highest, $number);
                $width = max($width, strlen((string) $number));
            }

            return $prefix.'-'.str_pad((string) ($highest + 1), $width, '0', STR_PAD_LEFT);
        });
    }
}
