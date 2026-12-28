<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Models\Step;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use App\Shared\Images\SharedImageResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * What anyone with the link can see: nothing about the account and no internal ids.
 *
 * @mixin Recipe
 */
class SharedRecipeResource extends JsonResource
{
    public function __construct(Recipe $recipe, private readonly ThemeId $themeId, private readonly FontId $fontId)
    {
        parent::__construct($recipe);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "Conchas de vainilla" */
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
            /** El de la receta o, si no tiene, el de la cuenta. */
            'theme_id' => $this->themeId,
            /** La de la receta o, si no tiene, la de la cuenta. */
            'font_id' => $this->fontId,
            'cover_image' => SharedImageResource::make($this->image($this->cover_image_id)),
            'ingredients' => IngredientResource::collection($this->ingredients),
            /** @var list<array{text: string, timer_seconds: int|null, image: SharedImageResource|null}> */
            'steps' => $this->steps->map(function (Step $step): array {
                $image = $this->image($step->image_id);

                return [
                    'text' => $step->text,
                    'timer_seconds' => $step->timer_seconds,
                    // Laravel does not turn an empty resource into null this deep.
                    'image' => $image ? SharedImageResource::make($image) : null,
                ];
            }),
            'images' => SharedImageResource::collection($this->images),
        ];
    }
}
