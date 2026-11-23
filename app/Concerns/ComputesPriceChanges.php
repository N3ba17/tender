<?php

namespace App\Concerns;

trait ComputesPriceChanges
{
    /**
     * Percentage change between a new and previous value, or null when unknown.
     */
    private function changePercentage(int|string|float $price, int|string|float|null $previousPrice): ?float
    {
        if ($previousPrice === null || (float) $previousPrice <= 0) {
            return null;
        }

        return round(((float) $price - (float) $previousPrice) / (float) $previousPrice * 100, 2);
    }

    /**
     * Categorise the magnitude of a change as a risk level.
     */
    private function riskLevel(?float $changePct): string
    {
        $magnitude = abs($changePct ?? 0);

        if ($magnitude >= 10) {
            return 'High';
        }

        if ($magnitude >= 5) {
            return 'Medium';
        }

        return 'Low';
    }
}
