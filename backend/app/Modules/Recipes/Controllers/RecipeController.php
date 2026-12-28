<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Examples\RecipeExamples;
use App\Modules\Recipes\Requests\ListRecipesRequest;
use App\Modules\Recipes\Requests\SaveRecipeRequest;
use App\Modules\Recipes\Resources\RecipeResource;
use App\Modules\Recipes\Resources\RecipeSummaryResource;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Validation\ValidationException;

/** Sample answers until phase 2. */
#[Group('Recipes')]
class RecipeController
{
    private const int PER_PAGE = 24;

    /**
     * La alacena: las recetas de la cuenta.
     *
     * Los filtros se pueden combinar. Trae 24 por página.
     *
     * @return AnonymousResourceCollection<CursorPaginator<int, RecipeSummaryResource>>
     */
    public function index(ListRecipesRequest $request): AnonymousResourceCollection
    {
        return RecipeSummaryResource::collection(new CursorPaginator(RecipeExamples::all(), self::PER_PAGE));
    }

    /**
     * Crea un borrador vacío.
     *
     * Responde 422 si la cuenta ya tiene 300 recetas.
     *
     * @throws ValidationException
     */
    public function store(): JsonResponse
    {
        return RecipeResource::make(RecipeExamples::draft())->response()->setStatusCode(201);
    }

    /**
     * Lee una receta completa.
     *
     * @throws ModelNotFoundException
     */
    public function show(string $recipe): RecipeResource
    {
        return RecipeResource::make(RecipeExamples::findOrFail($recipe));
    }

    /**
     * Guarda la receta completa.
     *
     * Los ingredientes, pasos y etiquetas que no llegan se borran. Si `version` ya no es la
     * actual, responde 409 y no guarda nada.
     *
     * @throws ModelNotFoundException
     */
    public function update(SaveRecipeRequest $request, string $recipe): RecipeResource
    {
        $example = RecipeExamples::findOrFail($recipe);

        abort_if($request->integer('version') !== $example->version, 409, 'La receta cambió en otro lugar.');

        $example->version++;

        return RecipeResource::make($example);
    }

    /**
     * Manda la receta a la papelera.
     *
     * @throws ModelNotFoundException
     */
    public function destroy(string $recipe): Response
    {
        RecipeExamples::findOrFail($recipe);

        return response()->noContent();
    }

    /**
     * Duplica la receta, con sus fotos.
     *
     * La copia empieza sin enlace público y sin marcar como favorita. Responde 422 si la cuenta
     * ya tiene 300 recetas.
     *
     * @throws ModelNotFoundException
     * @throws ValidationException
     */
    public function duplicate(string $recipe): JsonResponse
    {
        $copy = RecipeExamples::findOrFail($recipe)->forceFill([
            'id' => '01kdjq5v0000000000000000r4',
            'is_favorite' => false,
            'share_token' => null,
            'version' => 1,
        ]);

        return RecipeResource::make($copy)->response()->setStatusCode(201);
    }
}
