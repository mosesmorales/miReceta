<?php

namespace App\Modules\Accounts\Resources;

use App\Modules\Accounts\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class AdminUserResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            /** @format email */
            'email' => $this->email,
            'is_admin' => $this->is_admin,
            // Sin contar los que están en la papelera.
            'recipe_count' => $this->resource->recipeCount,
            'created_at' => $this->created_at,
        ];
    }
}
