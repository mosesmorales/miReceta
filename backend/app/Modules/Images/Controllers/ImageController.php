<?php

namespace App\Modules\Images\Controllers;

use App\Modules\Images\Requests\UploadImageRequest;
use App\Shared\Images\ImageData;
use App\Shared\Images\ImageResource;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

/** Sample answers until phase 2. */
#[Group('Images')]
class ImageController
{
    /**
     * Sube una foto a la receta.
     *
     * Queda al final de la galería. No cambia `version`. Responde 422 si la receta ya tiene 8 fotos.
     *
     * @throws ModelNotFoundException
     */
    public function store(UploadImageRequest $request, string $recipe): JsonResponse
    {
        $image = new ImageData(
            id: '01kdjq5v0000000000000000m3',
            urlLarge: 'https://example.com/recipe-images/3-1600.webp',
            urlSmall: 'https://example.com/recipe-images/3-480.webp',
            width: 1600,
            height: 1200,
            position: 3,
        );

        return ImageResource::make($image)->response()->setStatusCode(201);
    }

    /**
     * Borra una foto.
     *
     * Si era la portada o la foto de un paso, ese lugar queda vacío. No cambia `version`.
     *
     * @throws ModelNotFoundException
     */
    public function destroy(string $image): Response
    {
        return response()->noContent();
    }
}
