<?php

namespace App\Modules\Images\Services;

use App\Modules\Images\Models\Image;
use App\Shared\Images\ImageData;
use Illuminate\Support\Facades\DB;

/** The photos of a recipe, for the other modules. It does not check who owns the recipe. */
class ImageGallery
{
    public function __construct(private readonly ImageFiles $files) {}

    /**
     * Recipes without photos are left out.
     *
     * @param  list<string>  $recipeIds
     * @return array<string, list<ImageData>>
     */
    public function forRecipes(array $recipeIds): array
    {
        $galleries = [];

        foreach (Image::query()->whereIn('recipe_id', $recipeIds)->orderBy('position')->orderBy('id')->get() as $image) {
            $galleries[$image->recipe_id][] = $this->toData($image);
        }

        return $galleries;
    }

    /**
     * Copies the files and rows of every photo. If the caller's transaction rolls back, the
     * copied files are deleted.
     *
     * @return array<string, string> The new id of each photo, by its old id.
     */
    public function copy(string $userId, string $fromRecipeId, string $toRecipeId): array
    {
        return DB::transaction(function () use ($userId, $fromRecipeId, $toRecipeId): array {
            $ids = [];
            $images = Image::query()
                ->where('user_id', $userId)
                ->where('recipe_id', $fromRecipeId)
                ->orderBy('position')
                ->get();

            foreach ($images as $image) {
                $keys = $this->files->newKeys();
                DB::afterRollBack(fn () => $this->files->delete(array_values($keys)));

                $this->files->copy($image->key_large, $keys['key_large']);
                $this->files->copy($image->key_small, $keys['key_small']);

                $copy = $image->replicate()->forceFill(['recipe_id' => $toRecipeId, ...$keys]);
                $copy->save();
                $ids[$image->id] = $copy->id;
            }

            return $ids;
        });
    }

    /**
     * Deletes every photo of a recipe for good. The files go once the caller's transaction is
     * saved, so a rollback keeps them.
     */
    public function deleteAll(string $recipeId): void
    {
        $this->deleteWhere('recipe_id', $recipeId);
    }

    /** The same for every photo of an account, whatever its recipe. */
    public function deleteAllOfAccount(string $userId): void
    {
        $this->deleteWhere('user_id', $userId);
    }

    public function toData(Image $image): ImageData
    {
        return new ImageData(
            id: $image->id,
            urlLarge: $this->files->url($image->key_large),
            urlSmall: $this->files->url($image->key_small),
            width: $image->width,
            height: $image->height,
            position: $image->position,
        );
    }

    private function deleteWhere(string $column, string $id): void
    {
        DB::transaction(function () use ($column, $id): void {
            $images = Image::query()->where($column, $id)->get();
            Image::query()->whereKey($images->modelKeys())->delete();

            $keys = array_values($images->flatMap(fn (Image $image) => [$image->key_large, $image->key_small])->all());
            DB::afterCommit(fn () => $this->files->delete($keys));
        });
    }
}
