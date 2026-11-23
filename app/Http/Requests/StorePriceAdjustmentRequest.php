<?php

namespace App\Http\Requests;

use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePriceAdjustmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.resource_type' => ['required', 'string', Rule::in(['material', 'labor', 'equipment'])],
            'items.*.resource_id' => ['required', 'integer'],
            'items.*.proposed_price' => ['required', 'numeric', 'min:0'],
            'items.*.reason' => ['required', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            foreach ($this->input('items', []) as $index => $item) {
                $type = $item['resource_type'] ?? null;
                $id = $item['resource_id'] ?? null;

                if ($type && $id) {
                    $valid = match ($type) {
                        'material' => Material::where('id', $id)->exists(),
                        'labor' => Labor::where('id', $id)->exists(),
                        'equipment' => Equipment::where('id', $id)->exists(),
                        default => false,
                    };

                    if (! $valid) {
                        $validator->errors()->add(
                            "items.{$index}.resource_id",
                            "The selected {$type} does not exist."
                        );
                    }
                }
            }
        });
    }
}
