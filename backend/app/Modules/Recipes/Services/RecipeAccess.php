<?php

namespace App\Modules\Recipes\Services;

use App\Modules\Recipes\Models\Recipe;
use Illuminate\Database\Eloquent\ModelNotFoundException;

/**
 * What other modules may ask about a recipe.
 *
 * It depends on no other service, so any module can inject it without a cycle.
 */
final class RecipeAccess
{
    /**
     * @throws ModelNotFoundException when it does not exist, is in the trash or belongs to another account
     */
    public function ensureOwned(string $userId, string $recipeId): void
    {
        Recipe::query()->where('user_id', $userId)->findOrFail($recipeId, ['id']);
    }

    /**
     * The same check, and nobody else changes the recipe until the current transaction ends.
     *
     * @throws ModelNotFoundException when it does not exist, is in the trash or belongs to another account
     */
    public function lockOwned(string $userId, string $recipeId): void
    {
        Recipe::query()->where('user_id', $userId)->lockForUpdate()->findOrFail($recipeId, ['id']);
    }

    /**
     * Accounts without recipes are left out.
     *
     * @param  list<string>  $userIds
     * @return array<string, int>
     */
    public function countByAccount(array $userIds): array
    {
        return Recipe::query()->toBase()
            ->whereIn('user_id', $userIds)
            ->groupBy('user_id')
            ->selectRaw('user_id, count(*) as total')
            ->pluck('total', 'user_id')
            ->map(fn (mixed $total) => (int) $total)
            ->all();
    }
}
