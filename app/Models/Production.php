<?php

namespace App\Models;

use Database\Factories\ProductionFactory;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Production extends Model
{
    /** @use HasFactory<ProductionFactory> */
    use HasFactory, SoftDeletes;

    public const TYPES = ['product', 'mix_design'];

    public const STATUSES = ['draft', 'finalized'];

    public const UOMS = ['m³', 'm²', 'm', 'kg', 'Tonne', 'pcs', 'Litre', 'Bag', 'Roll', 'Gallon', 'Nr', 'Item', 'Lump Sum'];

    public const CEMENT_TYPES = ['OPC', 'PPC', 'SRC', 'SLAG', 'other'];

    protected $fillable = [
        'code',
        'type',
        'name',
        'description',
        'uom',
        'quantity',
        'status',
        'job_overhead_pct',
        'company_overhead_pct',
        'contingency_pct',
        'profit_pct',
        'firm_name',
        'grade',
        'cement_type',
        'cement_brand_material_id',
        'cement_brand',
        'trial_no',
        'designation_year',
        'approved_by',
        'approved_at',
        'target_strength_mpa',
        'slump_mm',
        'wc_ratio',
        'max_wc_ratio',
        'density_kg_m3',
        'batch_volume',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:2',
            'job_overhead_pct' => 'decimal:2',
            'company_overhead_pct' => 'decimal:2',
            'contingency_pct' => 'decimal:2',
            'profit_pct' => 'decimal:2',
            'trial_no' => 'integer',
            'designation_year' => 'integer',
            'approved_at' => 'datetime',
            'target_strength_mpa' => 'decimal:2',
            'slump_mm' => 'decimal:1',
            'wc_ratio' => 'decimal:3',
            'max_wc_ratio' => 'decimal:3',
            'density_kg_m3' => 'decimal:2',
            'batch_volume' => 'decimal:3',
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

    /**
     * The material picked as this mix design's cement brand. The brand name
     * is also snapshotted into cement_brand so it survives material deletion.
     */
    public function cementBrand(): BelongsTo
    {
        return $this->belongsTo(Material::class, 'cement_brand_material_id');
    }

    /**
     * The user who designated this mix design.
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function isMixDesign(): bool
    {
        return $this->type === 'mix_design';
    }

    #[Scope]
    protected function mixDesigns(Builder $query): Builder
    {
        return $query->where('type', 'mix_design');
    }

    #[Scope]
    protected function products(Builder $query): Builder
    {
        return $query->where('type', 'product');
    }
}
