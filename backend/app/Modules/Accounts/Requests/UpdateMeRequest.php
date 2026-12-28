<?php

namespace App\Modules\Accounts\Requests;

use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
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
        ];
    }
}
