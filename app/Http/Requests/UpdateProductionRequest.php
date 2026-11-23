<?php

namespace App\Http\Requests;

use App\Models\Production;
use App\Models\ProductionResource;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductionRequest extends FormRequest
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
            'description' => ['nullable', 'string', 'max:2000'],
            'uom' => ['required', Rule::in(Production::UOMS)],
            'quantity' => ['required', 'numeric', 'min:0'],
            'status' => ['sometimes', Rule::in(Production::STATUSES)],
            'job_overhead_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'company_overhead_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'contingency_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'profit_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'resources' => ['present', 'array'],
            'resources.*.resource_type' => ['required', Rule::in(ProductionResource::TYPES)],
            'resources.*.resource_id' => ['required', 'integer', 'min:1'],
            'resources.*.quantity_per_unit' => ['required', 'numeric', 'min:0'],
            'resources.*.utilization_factor' => ['nullable', 'numeric', 'min:0'],
            'resources.*.no_of_labor' => ['nullable', 'integer', 'min:0', 'max:999'],
            'resources.*.waste_pct' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ];
    }
}
