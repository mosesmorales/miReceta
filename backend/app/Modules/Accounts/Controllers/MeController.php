<?php

namespace App\Modules\Accounts\Controllers;

use App\Modules\Accounts\Models\User;
use App\Modules\Accounts\Requests\ChangePasswordRequest;
use App\Modules\Accounts\Requests\UpdateMeRequest;
use App\Modules\Accounts\Resources\UserResource;
use App\Modules\Accounts\Services\AccountService;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response as ApiResponse;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Http\Response;

#[Group('Accounts')]
class MeController
{
    /**
     * La cuenta con sesión abierta.
     */
    public function show(#[CurrentUser] User $user): UserResource
    {
        return UserResource::make($user);
    }

    /**
     * Cambia el nombre, el tema o la letra de la cuenta.
     *
     * Solo cambia los campos que llegan.
     */
    public function update(UpdateMeRequest $request, #[CurrentUser] User $user, AccountService $accounts): UserResource
    {
        return UserResource::make($accounts->update($user, $request->validated()));
    }

    /**
     * Cambia la contraseña de la cuenta.
     *
     * Cierra las demás sesiones de la cuenta, pero no esta.
     */
    #[ApiResponse(429, 'Demasiados intentos', type: 'array{message: string}')]
    public function changePassword(ChangePasswordRequest $request, #[CurrentUser] User $user, AccountService $accounts): Response
    {
        $accounts->changePassword($user, $request->string('password')->value());

        return response()->noContent();
    }
}
