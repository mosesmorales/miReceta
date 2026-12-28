<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Ingredient;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Ingredient */
class IngredientResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "Para la masa" */
            'group_name' => $this->group_name,
            /** @example "Harina de trigo" */
            'name' => $this->name,
            /** @example 500 */
            'quantity' => $this->quantity,
            'unit' => $this->unit,
            /** @example "Cernida" */
            'note' => $this->note,
        ];
    }
}
