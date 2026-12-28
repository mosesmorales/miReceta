<?php

namespace App\Modules\Recipes\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FavoriteRecipeRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'is_favorite' => ['required', 'boolean'],
        ];
    }
}
