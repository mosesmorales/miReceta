<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Examples\RecipeExamples;
use App\Modules\Recipes\Resources\SharedRecipeResource;
use App\Modules\Recipes\Resources\ShareLinkResource;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Response;

/** Sample answers until phase 2. */
#[Group('Sharing')]
class ShareController
{
    /**
     * Enciende el enlace público.
     *
     * Si ya estaba encendido, devuelve el mismo. No cambia `version`.
     *
     * @throws ModelNotFoundException
     */
    public function store(string $recipe): ShareLinkResource
    {
        $example = RecipeExamples::findOrFail($recipe);
        $example->share_token = RecipeExamples::SHARE_TOKEN;

        return ShareLinkResource::make($example);
    }

    /**
     * Apaga el enlace público.
     *
     * El enlace anterior deja de abrir para siempre. No cambia `version`.
     *
     * @throws ModelNotFoundException
     */
    public function destroy(string $recipe): Response
    {
        RecipeExamples::findOrFail($recipe);

        return response()->noContent();
    }

    /**
     * Lee una receta compartida, sin sesión.
     *
     * Responde 404 si el enlace no existe o está apagado.
     *
     * @throws ModelNotFoundException
     */
    public function show(string $token): SharedRecipeResource
    {
        abort_if($token !== RecipeExamples::SHARE_TOKEN, 404);

        return new SharedRecipeResource(RecipeExamples::conchas(), ThemeId::Conchita, FontId::Pasteleria);
    }
}
