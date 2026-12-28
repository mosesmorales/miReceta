<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Tag */
class TagResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "Pan dulce" */
            'name' => $this->name,
            /**
             * El valor para filtrar la alacena con `tag`.
             *
             * @example "pan-dulce"
             */
            'slug' => $this->slug,
        ];
    }
}
