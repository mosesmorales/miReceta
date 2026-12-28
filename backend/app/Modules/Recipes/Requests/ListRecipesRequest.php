<?php

namespace App\Modules\Recipes\Requests;

use App\Modules\Recipes\Enums\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListRecipesRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // Busca en el título.
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', Rule::enum(Category::class)],
            // El slug de la etiqueta.
            'tag' => ['nullable', 'string', 'max:60'],
            // Con true, solo las favoritas.
            'favorite' => ['nullable', 'boolean'],
            // El next_cursor de la página anterior.
            'cursor' => ['nullable', 'string'],
        ];
    }

    /** Browsers send the boolean as the text "true", which the boolean rule rejects. */
    protected function prepareForValidation(): void
    {
        $favorite = filter_var($this->query('favorite'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

        if ($this->filled('favorite') && $favorite !== null) {
            $this->merge(['favorite' => $favorite]);
        }
    }
}
