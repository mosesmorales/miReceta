<?php

namespace App\Modules\Recipes\Resources;

use App\Modules\Recipes\Models\Step;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Step */
class StepResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "Amasa hasta que la masa quede lisa." */
            'text' => $this->text,
            /** @example 600 */
            'timer_seconds' => $this->timer_seconds,
            /** Una de las fotos de `images`. */
            'image_id' => $this->image_id,
        ];
    }
}
