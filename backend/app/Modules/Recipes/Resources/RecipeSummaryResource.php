<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Recipe;
use App\Shared\Images\ImageResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Recipe */
class RecipeSummaryResource extends JsonResource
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
            'cover_image' => ImageResource::make($this->image($this->cover_image_id)),
            'is_favorite' => $this->is_favorite,
            'tags' => TagResource::collection($this->tags),
            /** @format date-time */
            'updated_at' => $this->updated_at,
        ];
    }
}
