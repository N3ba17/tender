<?php

namespace App\Http\Requests;

use App\Models\Labor;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLaborRequest extends FormRequest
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
            'uom' => ['required', Rule::in(Labor::UOMS)],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
            'category' => ['nullable', 'string', 'max:100'],
        ];
    }
}
