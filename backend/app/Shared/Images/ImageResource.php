<?php

namespace App\Shared\Images;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ImageData */
class ImageResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "01kdjq5v0000000000000000m1" */
            'id' => $this->id,
            /**
             * WebP de hasta 1600 px por lado.
             *
             * @format uri
             */
            'url_large' => $this->urlLarge,
            /**
             * WebP de hasta 480 px por lado, para la alacena.
             *
             * @format uri
             */
            'url_small' => $this->urlSmall,
            /** @example 1600 */
            'width' => $this->width,
            /** @example 1200 */
            'height' => $this->height,
            'position' => $this->position,
        ];
    }
}
