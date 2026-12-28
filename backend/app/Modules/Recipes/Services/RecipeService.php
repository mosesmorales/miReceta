<?php

namespace App\Modules\Recipes\Services;

use App\Modules\Images\Services\ImageGallery;
use App\Modules\Recipes\Models\Ingredient;
use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Models\Step;
use App\Shared\Images\ImageData;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class RecipeService
{
    public const int MAX_PER_ACCOUNT = 300;

    public function __construct(private ImageGallery $gallery, private TagService $tags) {}

    /** Fills in everything the full recipe shows. */
    public function load(Recipe $recipe): Recipe
    {
        $recipe->load(['ingredients', 'steps', 'tags']);
        $recipe->images = $this->photos($recipe);

        return $recipe;
    }

    /** Fills in what the pantry shows. */
    public function loadSummary(Recipe $recipe): Recipe
    {
        $recipe->load('tags');
        $recipe->images = $this->photos($recipe);

        return $recipe;
    }

    /** @throws ValidationException when the account is full */
    public function createDraft(string $userId): Recipe
    {
        return DB::transaction(function () use ($userId): Recipe {
            $this->ensureRoom($userId);

            $recipe = (new Recipe)->forceFill(['user_id' => $userId]);
            $recipe->save();

            return $this->load($recipe);
        });
    }

    /**
     * Replaces the whole recipe, only if nobody saved it after `$data['version']`.
     *
     * @param  array<string, mixed>  $data  validated by SaveRecipeRequest
     *
     * @throws ValidationException when a photo is not from this recipe
     */
    public function save(Recipe $recipe, array $data): Recipe
    {
        return DB::transaction(function () use ($recipe, $data): Recipe {
            // The lock makes a second save wait and then see the new version.
            $recipe = Recipe::query()->lockForUpdate()->findOrFail($recipe->id);

            abort_if((int) $data['version'] !== $recipe->version, 409, 'La receta cambió en otro lugar.');
            $this->ensureOwnPhotos($recipe, $data);

            $recipe->fill([
                ...$data,
                // Empty text arrives as null, and these columns do not accept it.
                'title' => $data['title'] ?? '',
                'description' => $data['description'] ?? '',
            ]);
            $recipe->version++;
            $recipe->save();

            $recipe->ingredients()->delete();
            Ingredient::query()->fillAndInsert($this->rows($recipe, $data['ingredients'], ['group_name', 'name', 'quantity', 'unit', 'note']));
            $recipe->steps()->delete();
            Step::query()->fillAndInsert($this->rows($recipe, $data['steps'], ['text', 'timer_seconds', 'image_id']));
            $recipe->tags()->sync($this->tags->findOrCreate($recipe->user_id, $data['tags']));

            return $this->load($recipe);
        });
    }

    /** Nobody can open the recipe again, so its photos do not stay at their public address. */
    public function delete(Recipe $recipe): void
    {
        DB::transaction(function () use ($recipe): void {
            // An upload or a copy in progress finishes first, or finds the recipe gone.
            Recipe::query()->lockForUpdate()->findOrFail($recipe->id)->delete();
            $this->gallery->deleteAll($recipe->id);
        });
    }

    /** @throws ValidationException when the account is full */
    public function duplicate(Recipe $recipe): Recipe
    {
        return DB::transaction(function () use ($recipe): Recipe {
            $this->ensureRoom($recipe->user_id);

            // Locked so the copy never mixes two versions.
            $original = Recipe::query()->lockForUpdate()->findOrFail($recipe->id);
            $copy = $original->replicate()->forceFill([
                'is_favorite' => false,
                'share_token' => null,
                'version' => 1,
                'cover_image_id' => null,
            ]);
            $copy->save();

            Ingredient::query()->fillAndInsert($this->rows(
                $copy,
                $original->ingredients->toArray(),
                ['group_name', 'name', 'quantity', 'unit', 'note'],
            ));
            $copy->tags()->sync($original->tags->modelKeys());

            // Before the steps, which point to the new photos.
            $newIds = $this->gallery->copy($recipe->user_id, $original->id, $copy->id);
            $copy->update(['cover_image_id' => $newIds[$original->cover_image_id ?? ''] ?? null]);
            Step::query()->fillAndInsert($this->rows(
                $copy,
                $original->steps->map(fn (Step $step) => [
                    'text' => $step->text,
                    'timer_seconds' => $step->timer_seconds,
                    'image_id' => $newIds[$step->image_id ?? ''] ?? null,
                ])->all(),
                ['text', 'timer_seconds', 'image_id'],
            ));

            return $this->load($copy);
        });
    }

    public function setFavorite(Recipe $recipe, bool $isFavorite): Recipe
    {
        // updated_at is the last time the recipe itself changed.
        Recipe::withoutTimestamps(fn () => $recipe->forceFill(['is_favorite' => $isFavorite])->save());

        return $this->loadSummary($recipe);
    }

    /** @return list<ImageData> */
    private function photos(Recipe $recipe): array
    {
        return $this->gallery->forRecipes([$recipe->id])[$recipe->id] ?? [];
    }

    private function ensureRoom(string $userId): void
    {
        // Without the lock, two requests at the same time could both see 299 recipes.
        DB::select('select pg_advisory_xact_lock(hashtextextended(?, 0))', ["recipes:{$userId}"]);

        if (Recipe::query()->where('user_id', $userId)->count() >= self::MAX_PER_ACCOUNT) {
            throw ValidationException::withMessages([
                'recipe' => 'Tu alacena está llena: caben '.self::MAX_PER_ACCOUNT.' recetas.',
            ]);
        }
    }

    /** @param  array<string, mixed>  $data */
    private function ensureOwnPhotos(Recipe $recipe, array $data): void
    {
        $fields = ['cover_image_id' => $data['cover_image_id']];
        foreach ($data['steps'] as $index => $step) {
            $fields["steps.{$index}.image_id"] = $step['image_id'];
        }

        $fields = array_filter($fields);
        if ($fields === []) {
            return;
        }

        $own = array_map(fn (ImageData $image) => $image->id, $this->photos($recipe));
        $foreign = array_diff($fields, $own);

        if ($foreign !== []) {
            throw ValidationException::withMessages(array_map(fn () => 'La foto no es de esta receta.', $foreign));
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @param  list<string>  $fields
     * @return list<array<string, mixed>>
     */
    private function rows(Recipe $recipe, array $items, array $fields): array
    {
        $rows = [];
        foreach (array_values($items) as $index => $item) {
            $row = ['recipe_id' => $recipe->id, 'position' => $index + 1];
            foreach ($fields as $field) {
                $row[$field] = $item[$field];
            }
            $rows[] = $row;
        }

        return $rows;
    }
}
