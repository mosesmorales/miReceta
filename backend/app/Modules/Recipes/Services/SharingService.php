<?php

namespace App\Modules\Recipes\Services;

use App\Modules\Recipes\Models\Recipe;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final readonly class SharingService
{
    public function __construct(private RecipeService $recipes) {}

    /** Turns the link on. If it was on already, it stays the same. */
    public function enable(Recipe $recipe): Recipe
    {
        return DB::transaction(function () use ($recipe): Recipe {
            $recipe = Recipe::query()->lockForUpdate()->findOrFail($recipe->id);
            $this->setToken($recipe, $recipe->share_token ?? Str::random(32));

            return $recipe;
        });
    }

    public function disable(Recipe $recipe): void
    {
        $this->setToken($recipe, null);
    }

    /** @throws ModelNotFoundException when the link does not exist, is off or its recipe is in the trash */
    public function find(string $token): Recipe
    {
        return $this->recipes->load(Recipe::query()->where('share_token', $token)->firstOrFail());
    }

    private function setToken(Recipe $recipe, ?string $token): void
    {
        // updated_at is the last time the recipe itself changed.
        Recipe::withoutTimestamps(fn () => $recipe->forceFill(['share_token' => $token])->save());
    }
}
