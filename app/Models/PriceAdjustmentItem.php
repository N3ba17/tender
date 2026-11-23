<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PriceAdjustmentItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'request_id',
        'resource_type',
        'resource_id',
        'current_price',
        'proposed_price',
        'reason',
    ];

    protected function casts(): array
    {
        return [
            'current_price' => 'decimal:2',
            'proposed_price' => 'decimal:2',
        ];
    }

    public const RESOURCE_TYPES = ['material', 'labor', 'equipment'];

    /**
     * @return BelongsTo<PriceAdjustmentRequest, $this>
     */
    public function request(): BelongsTo
    {
        return $this->belongsTo(PriceAdjustmentRequest::class, 'request_id');
    }

    /**
     * Get the underlying resource (Material, Labor, or Equipment).
     */
    public function getResource(): ?Model
    {
        return match ($this->resource_type) {
            'material' => Material::find($this->resource_id),
            'labor' => Labor::find($this->resource_id),
            'equipment' => Equipment::find($this->resource_id),
            default => null,
        };
    }
}
