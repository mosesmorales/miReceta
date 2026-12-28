<?php

namespace App\Modules\Recipes\Controllers;

use App\Modules\Recipes\Examples\RecipeExamples;
use App\Modules\Recipes\Resources\TagResource;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Sample answers until phase 2. */
#[Group('Recipes')]
class TagController
{
    /**
     * Las etiquetas de la cuenta, en orden alfabético.
     */
    public function index(): AnonymousResourceCollection
    {
        return TagResource::collection(RecipeExamples::tags()->sortBy('name')->values());
    }
}
