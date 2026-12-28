<?php

namespace App\Modules\Recipes\Services;

use App\Modules\Images\Services\ImageGallery;
use App\Modules\Recipes\Models\Recipe;
use Illuminate\Contracts\Pagination\CursorPaginator;
use Illuminate\Database\Eloquent\Builder;

final readonly class PantryService
{
    private const int PER_PAGE = 24;

    public function __construct(private ImageGallery $gallery) {}

    /**
     * @param  array<string, mixed>  $filters  validated by ListRecipesRequest
     * @return CursorPaginator<int, Recipe>
     */
    public function page(string $userId, array $filters): CursorPaginator
    {
        $page = Recipe::query()
            ->where('user_id', $userId)
            ->when($filters['search'] ?? null, fn (Builder $query, string $search) => $query->whereRaw(
                'strpos('.self::folded('title').', '.self::folded('?::text').') > 0',
                [$search],
            ))
            ->when($filters['category'] ?? null, fn (Builder $query, string $category) => $query->where('category', $category))
            ->when($filters['tag'] ?? null, fn (Builder $query, string $slug) => $query->whereRelation('tags', 'slug', $slug))
            ->when($filters['favorite'] ?? false, fn (Builder $query) => $query->where('is_favorite', true))
            ->with('tags')
            // Newest first. The ULID starts with the creation time and never changes, so an
            // autosave between two pages neither repeats nor skips a recipe.
            ->orderByDesc('id')
            ->cursorPaginate(self::PER_PAGE)
            ->withQueryString();

        $recipes = $page->items();
        $photos = $this->gallery->forRecipes(array_map(fn (Recipe $recipe) => $recipe->id, array_values($recipes)));
        foreach ($recipes as $recipe) {
            $recipe->images = $photos[$recipe->id] ?? [];
        }

        return $page;
    }

    /**
     * Without accents or capitals: "limon" finds "Limón".
     *
     * @param  literal-string  $expression
     * @return literal-string
     */
    private static function folded(string $expression): string
    {
        return "lower(regexp_replace(normalize({$expression}, NFD), '[\\u0300-\\u036f]', '', 'g'))";
    }
}
