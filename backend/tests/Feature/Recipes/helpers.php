<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Images\Models\Image;
use App\Modules\Recipes\Models\Recipe;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

function cook(string $name = 'ana'): User
{
    return User::create(['name' => $name, 'email' => "{$name}@example.com", 'password' => 'secret-123']);
}

/** @param  array<string, mixed>  $fields */
function recipeOf(User $user, array $fields = []): Recipe
{
    $recipe = (new Recipe)->forceFill(['user_id' => $user->id, ...$fields]);
    $recipe->save();

    return $recipe;
}

/** Needs Storage::fake('s3') first. */
function photoOf(Recipe $recipe, int $position = 1): Image
{
    $key = Str::random(12);
    Storage::disk('s3')->put("{$key}-1600.webp", 'large');
    Storage::disk('s3')->put("{$key}-480.webp", 'small');

    $image = (new Image)->forceFill([
        'user_id' => $recipe->user_id, 'recipe_id' => $recipe->id,
        'key_large' => "{$key}-1600.webp", 'key_small' => "{$key}-480.webp",
        'width' => 1600, 'height' => 1200, 'bytes' => 10, 'position' => $position,
    ]);
    $image->save();

    return $image;
}

/**
 * @param  array<string, mixed>  $changes
 * @return array<string, mixed>
 */
function savePayload(array $changes = []): array
{
    return [
        'version' => 1, 'title' => 'Conchas', 'description' => 'Pan dulce.', 'category' => 'pan', 'servings' => 12,
        'prep_minutes' => 40, 'cook_minutes' => 20, 'difficulty' => 'media', 'theme_id' => 'conchita',
        'font_id' => 'pasteleria', 'cover_image_id' => null,
        'ingredients' => [
            ['group_name' => 'Para la masa', 'name' => 'Leche', 'quantity' => 0.6667, 'unit' => 'taza', 'note' => 'Tibia'],
            ['group_name' => null, 'name' => 'Sal', 'quantity' => null, 'unit' => 'al gusto', 'note' => null],
        ],
        'steps' => [
            ['text' => 'Mezcla.', 'timer_seconds' => null, 'image_id' => null],
            ['text' => 'Hornea.', 'timer_seconds' => 1200, 'image_id' => null],
        ],
        'tags' => ['Pan dulce', 'Domingo'],
        ...$changes,
    ];
}
