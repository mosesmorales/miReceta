<?php

namespace App\Modules\Accounts\Requests;

use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMeRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:80'],
            'theme_id' => ['sometimes', 'required', Rule::enum(ThemeId::class)],
            'font_id' => ['sometimes', 'required', Rule::enum(FontId::class)],
            // Solo acepta true: marca que la persona ya respondió qué tema quiere.
            'theme_chosen' => ['sometimes', 'boolean', $this->mustBeTrue(...)],
        ];
    }

    /** The "accepted" rule would add values such as "yes" to the contract. */
    private function mustBeTrue(string $attribute, mixed $value, Closure $fail): void
    {
        if (! filter_var($value, FILTER_VALIDATE_BOOLEAN)) {
            $fail('validation.in')->translate();
        }
    }
}
