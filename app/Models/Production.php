<?php

namespace App\Models;

use Database\Factories\ProductionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Production extends Model
{
    /** @use HasFactory<ProductionFactory> */
    use HasFactory, SoftDeletes;

    public const STATUSES = ['draft', 'finalized'];

    public const UOMS = ['m³', 'm²', 'm', 'kg', 'Tonne', 'pcs', 'Litre', 'Bag', 'Roll', 'Gallon', 'Nr', 'Item', 'Lump Sum'];

    protected $fillable = [
        'code',
        'name',
        'description',
        'uom',
        'quantity',
        'status',
        'job_overhead_pct',
        'company_overhead_pct',
        'contingency_pct',
        'profit_pct',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:2',
            'job_overhead_pct' => 'decimal:2',
            'company_overhead_pct' => 'decimal:2',
            'contingency_pct' => 'decimal:2',
            'profit_pct' => 'decimal:2',
        ];
    }

    /**
     * @return HasMany<ProductionResource, $this>
     */
    public function resources(): HasMany
    {
        return $this->hasMany(ProductionResource::class)
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
