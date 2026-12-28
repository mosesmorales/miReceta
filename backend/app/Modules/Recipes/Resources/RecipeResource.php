<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Recipe;
use App\Shared\Images\ImageResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Recipe */
class RecipeResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "01kdjq5v0000000000000000r1" */
            'id' => $this->id,
            /**
             * Vacío mientras el borrador no tenga título.
             *
             * @example "Conchas de vainilla"
             */
            'title' => $this->title,
            /** @example "Pan dulce suave con costra crujiente." */
            'description' => $this->description,
            'category' => $this->category,
            /** @example 12 */
            'servings' => $this->servings,
            /** @example 40 */
            'prep_minutes' => $this->prep_minutes,
            /** @example 20 */
            'cook_minutes' => $this->cook_minutes,
            'difficulty' => $this->difficulty,
            /** null usa el tema de la cuenta. */
            'theme_id' => $this->theme_id,
            /** null usa la letra de la cuenta. */
            'font_id' => $this->font_id,
            /** Una de las fotos de `images`. */
            'cover_image_id' => $this->cover_image_id,
            'is_favorite' => $this->is_favorite,
            /** null si el enlace está apagado. La página pública es `/r/{share_token}`. */
            'share_token' => $this->share_token,
            /**
             * Se manda de regreso al guardar.
             *
             * @example 3
             */
            'version' => $this->version,
            'ingredients' => IngredientResource::collection($this->ingredients),
            'steps' => StepResource::collection($this->steps),
            'images' => ImageResource::collection($this->images),
            'tags' => TagResource::collection($this->tags),
            /** @format date-time */
            'created_at' => $this->created_at,
            /** @format date-time */
            'updated_at' => $this->updated_at,
        ];
    }
}
