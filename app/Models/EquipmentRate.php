<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentRate extends Model
{
    use HasFactory;

    protected $fillable = [
        'equipment_id',
        'rate',
        'fuel_rate_per_hour',
        'maintenance_rate_per_hour',
        'effective_date',
        'reason',
        'user_id',
    ];

    protected function casts(): array
    {
        return [
            'rate' => 'decimal:2',
            'fuel_rate_per_hour' => 'decimal:2',
            'maintenance_rate_per_hour' => 'decimal:2',
            'effective_date' => 'date',
        ];
    }

    /**
     * @return BelongsTo<Equipment, $this>
     */
    public function equipment(): BelongsTo
    {
        return $this->belongsTo(Equipment::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
