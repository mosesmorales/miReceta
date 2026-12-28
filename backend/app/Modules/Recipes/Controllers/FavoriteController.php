<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Examples\RecipeExamples;
use App\Modules\Recipes\Requests\FavoriteRecipeRequest;
use App\Modules\Recipes\Resources\RecipeSummaryResource;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Database\Eloquent\ModelNotFoundException;

/** Sample answers until phase 2. */
#[Group('Recipes')]
class FavoriteController
{
    /**
     * Marca o desmarca la receta como favorita.
     *
     * No cambia `version`.
     *
     * @throws ModelNotFoundException
     */
    public function update(FavoriteRecipeRequest $request, string $recipe): RecipeSummaryResource
    {
        $example = RecipeExamples::findOrFail($recipe);
        $example->is_favorite = $request->boolean('is_favorite');

        return RecipeSummaryResource::make($example);
    }
}
