<?php

namespace App\Models;

use Database\Factories\EquipmentFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Equipment extends Model
{
    /** @use HasFactory<EquipmentFactory> */
    use HasFactory, SoftDeletes;

    public const UOMS = ['Hour', 'Day', 'Week', 'Month'];

    protected $fillable = [
        'name',
        'code',
        'category',
        'brand_model',
        'serial_number',
        'plate_number',
        'ownership_type',
        'uom',
        'status',
        'rental_rate',
        'lessor',
        'purchase_cost',
        'purchase_date',
        'salvage_value',
        'useful_life_years',
        'annual_working_hours',
        'fuel_rate_per_hour',
        'maintenance_rate_per_hour',
    ];

    protected function casts(): array
    {
        return [
            'rental_rate' => 'decimal:2',
            'purchase_cost' => 'decimal:2',
            'purchase_date' => 'date',
            'salvage_value' => 'decimal:2',
            'useful_life_years' => 'integer',
            'annual_working_hours' => 'integer',
            'fuel_rate_per_hour' => 'decimal:2',
            'maintenance_rate_per_hour' => 'decimal:2',
        ];
    }

    /**
     * @return HasMany<EquipmentRate, $this>
     */
    public function rateHistory(): HasMany
    {
        return $this->hasMany(EquipmentRate::class)
            ->orderByDesc('effective_date')
            ->orderByDesc('id');
    }

    #[Scope]
    protected function active(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    #[Scope]
    protected function rented(Builder $query): Builder
    {
        return $query->where('ownership_type', 'rented');
    }

    #[Scope]
    protected function owned(Builder $query): Builder
    {
        return $query->where('ownership_type', 'owned');
    }
}
