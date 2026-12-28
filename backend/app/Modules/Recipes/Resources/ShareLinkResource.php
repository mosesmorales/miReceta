<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Recipe;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Recipe */
class ShareLinkResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /**
             * La página pública es `/r/{share_token}`.
             *
             * @var string
             *
             * @example "ejemplo-conchas-de-vainilla"
             */
            'share_token' => $this->share_token,
        ];
    }
}
