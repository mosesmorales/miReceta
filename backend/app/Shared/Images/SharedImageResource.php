<?php

namespace App\Shared\Images;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A photo in a public link: no internal id.
 *
 * @mixin ImageData
 */
class SharedImageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @format uri */
            'url_large' => $this->urlLarge,
            /** @format uri */
            'url_small' => $this->urlSmall,
            /** @example 1600 */
            'width' => $this->width,
            /** @example 1200 */
            'height' => $this->height,
        ];
    }
}
