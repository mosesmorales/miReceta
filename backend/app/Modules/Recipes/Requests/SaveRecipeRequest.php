<?php

namespace App\Modules\Recipes\Requests;

use App\Modules\Recipes\Enums\Category;
use App\Modules\Recipes\Enums\Difficulty;
use App\Modules\Recipes\Enums\Unit;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveRecipeRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // La versión que se leyó. Si ya no es la actual, responde 409 y no guarda nada.
            'version' => ['required', 'integer', 'min:1'],
            'title' => ['present', 'nullable', 'string', 'max:120'],
            'description' => ['present', 'nullable', 'string', 'max:2000'],
            'category' => ['present', 'nullable', Rule::enum(Category::class)],
            'servings' => ['required', 'integer', 'min:1', 'max:100'],
            'prep_minutes' => ['present', 'nullable', 'integer', 'min:0', 'max:10080'],
            'cook_minutes' => ['present', 'nullable', 'integer', 'min:0', 'max:10080'],
            'difficulty' => ['present', 'nullable', Rule::enum(Difficulty::class)],
            // null usa el tema de la cuenta.
            'theme_id' => ['present', 'nullable', Rule::enum(ThemeId::class)],
            // null usa la letra de la cuenta.
            'font_id' => ['present', 'nullable', Rule::enum(FontId::class)],
            // Una foto de esta misma receta.
            'cover_image_id' => ['present', 'nullable', 'ulid'],
            // En el orden en que se muestran.
            'ingredients' => ['present', 'array', 'list', 'max:60'],
            'ingredients.*.group_name' => ['present', 'nullable', 'string', 'max:80'],
            'ingredients.*.name' => ['required', 'string', 'max:120'],
            // Se redondea a 3 decimales.
            'ingredients.*.quantity' => ['present', 'nullable', 'numeric', 'min:0', 'max:99999'],
            'ingredients.*.unit' => ['present', 'nullable', Rule::enum(Unit::class)],
            'ingredients.*.note' => ['present', 'nullable', 'string', 'max:200'],
            // En el orden en que se siguen.
            'steps' => ['present', 'array', 'list', 'max:40'],
            'steps.*.text' => ['required', 'string', 'max:2000'],
            'steps.*.timer_seconds' => ['present', 'nullable', 'integer', 'min:1', 'max:86400'],
            // Una foto de esta misma receta.
            'steps.*.image_id' => ['present', 'nullable', 'ulid'],
            // Nombres de etiqueta. Las que no existen se crean.
            'tags' => ['present', 'array', 'list', 'max:20'],
            'tags.*' => ['required', 'string', 'max:40'],
        ];
    }
}
