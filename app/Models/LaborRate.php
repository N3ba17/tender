<?php

namespace App\Models;

use Database\Factories\LaborRateFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LaborRate extends Model
{
    /** @use HasFactory<LaborRateFactory> */
    use HasFactory;

    protected $fillable = [
        'labor_id',
        'rate',
        'effective_date',
        'reason',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'rate' => 'decimal:2',
            'effective_date' => 'date',
        ];
    }

    /**
     * @return BelongsTo<Labor, $this>
     */
    public function labor(): BelongsTo
    {
        return $this->belongsTo(Labor::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
