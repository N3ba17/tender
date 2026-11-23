<?php

namespace App\Http\Requests;

use App\Models\Equipment;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEquipmentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'brand_model' => ['nullable', 'string', 'max:255'],
            'serial_number' => ['nullable', 'string', 'max:100'],
            'plate_number' => ['nullable', 'string', 'max:50'],
            'ownership_type' => ['required', Rule::in(['rented', 'owned'])],
            'uom' => ['required', Rule::in(Equipment::UOMS)],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],

            // Rented
            'rental_rate' => ['required_if:ownership_type,rented', 'numeric', 'min:0'],
            'lessor' => ['nullable', 'string', 'max:255'],

            // Owned
            'purchase_cost' => ['required_if:ownership_type,owned', 'numeric', 'min:0'],
            'purchase_date' => ['required_if:ownership_type,owned', 'date'],
            'salvage_value' => ['nullable', 'numeric', 'min:0'],
            'useful_life_years' => ['required_if:ownership_type,owned', 'integer', 'min:1', 'max:100'],
            'annual_working_hours' => ['nullable', 'integer', 'min:1', 'max:8760'],

            // Operating cost
            'fuel_rate_per_hour' => ['nullable', 'numeric', 'min:0'],
            'maintenance_rate_per_hour' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}
