<?php

namespace App\Models;

use Database\Factories\ProductionResourceFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductionResource extends Model
{
    /** @use HasFactory<ProductionResourceFactory> */
    use HasFactory;

    public const TYPES = ['material', 'labor', 'equipment', 'production'];

    public const CONSTITUENT_ROLES = ['cement', 'water', 'fine_aggregate', 'coarse_aggregate', 'admixture', 'other'];

    protected $fillable = [
        'production_id',
        'resource_type',
        'resource_id',
        'code',
        'name',
        'uom',
        'quantity_per_unit',
        'utilization_factor',
        'no_of_labor',
        'rate',
        'waste_pct',
        'sort_order',
        'constituent_role',
    ];

    protected function casts(): array
    {
        return [
            'quantity_per_unit' => 'decimal:2',
            'utilization_factor' => 'decimal:2',
            'no_of_labor' => 'integer',
            'rate' => 'decimal:2',
            'waste_pct' => 'decimal:2',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Production, $this>
     */
    public function production(): BelongsTo
    {
        return $this->belongsTo(Production::class);
    }

    /**
     * The line cost contribution per unit of output.
     *
     * Labor lines multiply headcount × rate-periods per unit × utilization
     * by the rate: no_of_labor × quantity_per_unit × utilization_factor ×
     * rate. There is no implicit hours-per-day multiplier — the estimator
     * types the periods (hours, days, …) matching the labor rate's uom.
     *
     * Every other line applies quantity × rate × (1 + waste%); labor never
     * carries a waste allowance.
     */
    public function lineCostPerUnit(): float
    {
        if ($this->resource_type === 'labor') {
            $headcount = (float) ($this->no_of_labor ?? 1);
            $periods = (float) $this->quantity_per_unit;
            $utilization = (float) ($this->utilization_factor ?? 1);

            return round($headcount * $periods * $utilization * (float) $this->rate, 2);
        }

        $base = (float) $this->quantity_per_unit * (float) $this->rate;
        $factor = 1 + ((float) ($this->waste_pct ?? 0) / 100);

        return round($base * $factor, 2);
    }
}
