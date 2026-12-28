<?php

namespace App\Modules\Images\Controllers;

use App\Modules\Images\Requests\UploadImageRequest;
use App\Modules\Images\Services\ImageService;
use App\Shared\Images\ImageResource;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response as ApiResponse;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

#[Group('Images')]
class ImageController
{
    public function __construct(private readonly ImageService $images) {}

    /**
     * Sube una foto a la receta.
     *
     * Queda al final de la galería. No cambia `version`. Responde 422 si la receta ya tiene 8 fotos.
     *
     * @throws ModelNotFoundException
     */
    #[ApiResponse(429, 'Demasiadas fotos seguidas', type: 'array{message: string}')]
    public function store(UploadImageRequest $request, string $recipe): JsonResponse
    {
        $image = $this->images->upload($this->userId($request), $recipe, $request->photoPath());

        return ImageResource::make($image)->response()->setStatusCode(201);
    }

    /**
     * Borra una foto.
     *
     * Si era la portada o la foto de un paso, ese lugar queda vacío. No cambia `version`.
     *
     * @throws ModelNotFoundException
     */
    public function destroy(Request $request, string $image): Response
    {
        $this->images->delete($this->userId($request), $image);

        return response()->noContent();
    }

    private function userId(Request $request): string
    {
        return (string) $request->user()?->getAuthIdentifier();
    }
}
