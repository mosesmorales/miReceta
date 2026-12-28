<?php

namespace App\Modules\Recipes\Policies;

use App\Modules\Recipes\Models\Recipe;
use Illuminate\Contracts\Auth\Authenticatable;

/** Recipe::resolveRouteBinding() asks this policy on every route. */
class RecipePolicy
{
    public function manage(Authenticatable $user, Recipe $recipe): bool
    {
        return $recipe->user_id === $user->getAuthIdentifier();
    }
}
