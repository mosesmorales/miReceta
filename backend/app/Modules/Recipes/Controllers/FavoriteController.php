<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Requests\FavoriteRecipeRequest;
use App\Modules\Recipes\Resources\RecipeSummaryResource;
use App\Modules\Recipes\Services\RecipeService;
use Dedoc\Scramble\Attributes\Group;

#[Group('Recipes')]
class FavoriteController
{
    /**
     * Marca o desmarca la receta como favorita.
     *
     * No cambia `version`.
     */
    public function update(FavoriteRecipeRequest $request, Recipe $recipe, RecipeService $recipes): RecipeSummaryResource
    {
        return RecipeSummaryResource::make($recipes->setFavorite($recipe, $request->boolean('is_favorite')));
    }
}
