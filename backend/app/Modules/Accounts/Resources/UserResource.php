<?php

namespace App\Modules\Accounts\Resources;

use App\Modules\Accounts\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @example "01kdjq5v0000000000000000a1" */
            'id' => $this->id,
            /** @example "Lupita" */
            'name' => $this->name,
            /**
             * @format email
             *
             * @example "lupita@example.com"
             */
            'email' => $this->email,
            'theme_id' => $this->theme_id,
            'font_id' => $this->font_id,
            // Si la persona ya respondió qué tema quiere, aunque haya saltado la pregunta.
            'theme_chosen' => $this->theme_chosen_at !== null,
            // Si puede administrar las cuentas de otros.
            'is_admin' => $this->is_admin,
        ];
    }
}
