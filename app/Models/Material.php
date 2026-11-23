<?php

namespace App\Models;

use Database\Factories\MaterialFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Material extends Model
{
    /** @use HasFactory<MaterialFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'category',
        'supplier',
        'lead_time_days',
        'uom',
        'current_price',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'current_price' => 'decimal:2',
        ];
    }

    /**
     * @return HasMany<MaterialPrice, $this>
     */
    public function priceHistory(): HasMany
    {
        return $this->hasMany(MaterialPrice::class)
            ->orderByDesc('effective_date')
            ->orderByDesc('id');
    }

    #[Scope]
    protected function active(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }
}
