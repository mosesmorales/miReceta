<?php

namespace App\Modules\Accounts\Controllers;

use App\Modules\Accounts\Examples\UserExample;
use App\Modules\Accounts\Requests\UpdateMeRequest;
use App\Modules\Accounts\Resources\UserResource;
use Dedoc\Scramble\Attributes\Group;

/** Sample answers until phase 2. */
#[Group('Accounts')]
class MeController
{
    /**
     * La cuenta con sesión abierta.
     */
    public function show(): UserResource
    {
        return UserResource::make(UserExample::make());
    }

    /**
     * Cambia el nombre, el tema o la letra de la cuenta.
     *
     * Solo cambia los campos que llegan.
     */
    public function update(UpdateMeRequest $request): UserResource
    {
        return UserResource::make(UserExample::make()->fill($request->validated()));
    }
}
