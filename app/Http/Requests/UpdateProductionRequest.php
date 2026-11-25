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
        $isMixDesign = ($this->input('type') ?? $this->route('production')?->type) === 'mix_design';

        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'uom' => ['required', Rule::in(Production::UOMS)],
            'quantity' => ['required', 'numeric', 'min:0'],
            'status' => ['sometimes', Rule::in(Production::STATUSES)],
            'type' => ['sometimes', Rule::in(Production::TYPES)],
            'job_overhead_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'company_overhead_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'contingency_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'profit_pct' => ['required', 'numeric', 'min:0', 'max:100'],
            'firm_name' => ['nullable', 'string', 'max:255', Rule::requiredIf($isMixDesign)],
            'grade' => ['nullable', 'string', 'max:50', Rule::requiredIf($isMixDesign)],
            'cement_type' => ['nullable', Rule::in(Production::CEMENT_TYPES), Rule::requiredIf($isMixDesign)],
            'cement_brand_material_id' => ['nullable', 'integer', 'min:1', Rule::exists('materials', 'id'), Rule::requiredIf($isMixDesign)],
            'trial_no' => ['nullable', 'integer', 'min:1', 'max:999999', Rule::requiredIf($isMixDesign)],
            'designation_year' => ['nullable', 'integer', 'min:1900', 'max:2100', Rule::requiredIf($isMixDesign)],
            'target_strength_mpa' => ['nullable', 'numeric', 'min:0', 'max:200'],
            'slump_mm' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'wc_ratio' => ['nullable', 'numeric', 'min:0', 'max:1'],
            'max_wc_ratio' => ['nullable', 'numeric', 'min:0', 'max:1'],
            'density_kg_m3' => ['nullable', 'numeric', 'min:0', 'max:4000'],
            'batch_volume' => ['nullable', 'numeric', 'min:0'],
            'resources' => ['present', 'array'],
            'resources.*.resource_type' => ['required', Rule::in(ProductionResource::TYPES)],
            'resources.*.resource_id' => ['required', 'integer', 'min:1'],
            'resources.*.quantity_per_unit' => ['required', 'numeric', 'min:0'],
            'resources.*.utilization_factor' => ['nullable', 'numeric', 'min:0'],
            'resources.*.no_of_labor' => ['nullable', 'integer', 'min:0', 'max:999'],
            'resources.*.waste_pct' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'resources.*.constituent_role' => ['nullable', Rule::in(ProductionResource::CONSTITUENT_ROLES)],
        ];
    }
}
