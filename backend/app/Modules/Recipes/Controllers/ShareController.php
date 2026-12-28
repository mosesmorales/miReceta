<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Accounts\Services\AccountAppearance;
use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Resources\SharedRecipeResource;
use App\Modules\Recipes\Resources\ShareLinkResource;
use App\Modules\Recipes\Services\SharingService;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Response;

#[Group('Sharing')]
class ShareController
{
    public function __construct(private readonly SharingService $sharing) {}

    /**
     * Enciende el enlace público.
     *
     * Si ya estaba encendido, devuelve el mismo. No cambia `version`.
     */
    public function store(Recipe $recipe): ShareLinkResource
    {
        return ShareLinkResource::make($this->sharing->enable($recipe));
    }

    /**
     * Apaga el enlace público.
     *
     * El enlace anterior deja de abrir para siempre. No cambia `version`.
     */
    public function destroy(Recipe $recipe): Response
    {
        $this->sharing->disable($recipe);

        return response()->noContent();
    }

    /**
     * Lee una receta compartida, sin sesión.
     *
     * Responde 404 si el enlace no existe o está apagado.
     *
     * @throws ModelNotFoundException
     */
    public function show(string $token, AccountAppearance $appearance): SharedRecipeResource
    {
        $recipe = $this->sharing->find($token);

        return new SharedRecipeResource(
            $recipe,
            $recipe->theme_id ?? $appearance->themeFor($recipe->user_id),
            $recipe->font_id ?? $appearance->fontFor($recipe->user_id),
        );
    }
}
