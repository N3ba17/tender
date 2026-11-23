<?php

namespace App\Models;

use Database\Factories\LaborFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Labor extends Model
{
    /** @use HasFactory<LaborFactory> */
    use HasFactory, SoftDeletes;

    protected $table = 'labor';

    public const UOMS = ['Hour', 'Day', 'Week', 'Month'];

    protected $fillable = [
        'name',
        'code',
        'category',
        'uom',
        'current_rate',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'current_rate' => 'decimal:2',
        ];
    }

    /**
     * @return HasMany<LaborRate, $this>
     */
    public function rateHistory(): HasMany
    {
        return $this->hasMany(LaborRate::class)
            ->orderByDesc('effective_date')
            ->orderByDesc('id');
    }

    #[Scope]
    protected function active(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }
}
