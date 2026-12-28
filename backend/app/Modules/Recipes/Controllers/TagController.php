<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Resources\TagResource;
use App\Modules\Recipes\Services\TagService;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

#[Group('Recipes')]
class TagController
{
    /**
     * Las etiquetas de la cuenta, en orden alfabético.
     */
    public function index(Request $request, TagService $tags): AnonymousResourceCollection
    {
        return TagResource::collection($tags->inUse((string) $request->user()?->getAuthIdentifier()));
    }
}
