<?php

namespace App\Modules\Images\Services;

use App\Modules\Images\Models\Image;
use App\Modules\Recipes\Services\RecipeAccess;
use App\Shared\Images\ImageData;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class ImageService
{
    public const int MAX_PER_RECIPE = 8;

    public function __construct(
        private readonly RecipeAccess $recipes,
        private readonly PhotoEncoder $encoder,
        private readonly ImageFiles $files,
        private readonly ImageGallery $gallery,
    ) {}

    /**
     * @throws ModelNotFoundException
     * @throws ValidationException
     */
    public function upload(string $userId, string $recipeId, string $path): ImageData
    {
        $this->recipes->ensureOwned($userId, $recipeId);
        // Checked again under the lock. This one avoids the work when the recipe is already full.
        $this->ensureRoom($recipeId);

        $photo = $this->encoder->encode($path);
        $keys = $this->files->newKeys();

        try {
            // Outside the transaction, so a slow bucket does not keep the recipe locked.
            $this->files->put($keys['key_large'], $photo->large);
            $this->files->put($keys['key_small'], $photo->small);

            $image = DB::transaction(function () use ($userId, $recipeId, $photo, $keys): Image {
                $this->recipes->lockOwned($userId, $recipeId);
                $this->ensureRoom($recipeId);

                $image = (new Image)->forceFill([
                    'user_id' => $userId,
                    'recipe_id' => $recipeId,
                    ...$keys,
                    'width' => $photo->width,
                    'height' => $photo->height,
                    'bytes' => $photo->bytes(),
                    'position' => (int) Image::query()->where('recipe_id', $recipeId)->max('position') + 1,
                ]);
                $image->save();

                return $image;
            });
        } catch (Throwable $e) {
            $this->files->delete(array_values($keys));

            throw $e;
        }

        return $this->gallery->toData($image);
    }

    /**
     * The database empties the cover and the step that used the photo.
     *
     * @throws ModelNotFoundException
     */
    public function delete(string $userId, string $imageId): void
    {
        $image = Image::query()->where('user_id', $userId)->findOrFail($imageId);

        DB::transaction(function () use ($userId, $image): void {
            $this->recipes->lockOwned($userId, $image->recipe_id);
            $image->delete();
        });

        $this->files->delete([$image->key_large, $image->key_small]);
    }

    /** @throws ValidationException */
    private function ensureRoom(string $recipeId): void
    {
        if (Image::query()->where('recipe_id', $recipeId)->count() >= self::MAX_PER_RECIPE) {
            throw ValidationException::withMessages(['image' => 'La receta ya tiene 8 fotos.']);
        }
    }
}
