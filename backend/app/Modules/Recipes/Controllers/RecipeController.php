<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Requests\ListRecipesRequest;
use App\Modules\Recipes\Requests\SaveRecipeRequest;
use App\Modules\Recipes\Resources\RecipeResource;
use App\Modules\Recipes\Resources\RecipeSummaryResource;
use App\Modules\Recipes\Services\PantryService;
use App\Modules\Recipes\Services\RecipeService;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response as ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Validation\ValidationException;

#[Group('Recipes')]
class RecipeController
{
    public function __construct(private readonly RecipeService $recipes) {}

    /**
     * La alacena: las recetas de la cuenta.
     *
     * Los filtros se pueden combinar. Trae 24 por página, primero las más nuevas.
     *
     * @return AnonymousResourceCollection<CursorPaginator<int, RecipeSummaryResource>>
     */
    public function index(ListRecipesRequest $request, PantryService $pantry): AnonymousResourceCollection
    {
        return RecipeSummaryResource::collection($pantry->page((string) $request->user()?->getAuthIdentifier(), $request->validated()));
    }

    /**
     * Crea un borrador vacío.
     *
     * Responde 422 si la cuenta ya tiene 300 recetas.
     *
     * @throws ValidationException
     */
    public function store(Request $request): JsonResponse
    {
        return RecipeResource::make($this->recipes->createDraft((string) $request->user()?->getAuthIdentifier()))->response()->setStatusCode(201);
    }

    /**
     * Lee una receta completa.
     */
    public function show(Recipe $recipe): RecipeResource
    {
        return RecipeResource::make($this->recipes->load($recipe));
    }

    /**
     * Guarda la receta completa.
     *
     * Los ingredientes, pasos y etiquetas que no llegan se borran. Si `version` ya no es la
     * actual, responde 409 y no guarda nada.
     */
    #[ApiResponse(409, 'La receta cambió en otro lugar', type: 'array{message: string}')]
    public function update(SaveRecipeRequest $request, Recipe $recipe): RecipeResource
    {
        return RecipeResource::make($this->recipes->save($recipe, $request->validated()));
    }

    /**
     * Manda la receta a la papelera.
     *
     * Sus fotos se borran para siempre.
     */
    public function destroy(Recipe $recipe): Response
    {
        $this->recipes->delete($recipe);

        return response()->noContent();
    }

    /**
     * Duplica la receta, con sus fotos.
     *
     * La copia empieza sin enlace público y sin marcar como favorita. Responde 422 si la cuenta
     * ya tiene 300 recetas.
     *
     * @throws ValidationException
     */
    #[ApiResponse(429, 'Demasiadas copias seguidas', type: 'array{message: string}')]
    public function duplicate(Recipe $recipe): JsonResponse
    {
        return RecipeResource::make($this->recipes->duplicate($recipe))->response()->setStatusCode(201);
    }
}
