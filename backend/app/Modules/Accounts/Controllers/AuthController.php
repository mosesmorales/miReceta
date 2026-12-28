<?php

namespace App\Modules\Accounts\Controllers;

use App\Modules\Accounts\Examples\UserExample;
use App\Modules\Accounts\Requests\LoginRequest;
use App\Modules\Accounts\Requests\RegisterRequest;
use App\Modules\Accounts\Resources\UserResource;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response as ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

/** Sample answers: no account is created and no session is opened until phase 2. */
#[Group('Accounts')]
class AuthController
{
    /**
     * Crea la cuenta e inicia sesión.
     */
    #[ApiResponse(429, 'Demasiados intentos', type: 'array{message: string}')]
    public function register(RegisterRequest $request): JsonResponse
    {
        return UserResource::make(UserExample::make())->response()->setStatusCode(201);
    }

    /**
     * Inicia sesión.
     *
     * Si el correo o la contraseña no coinciden, responde 422 con el error en `email`.
     */
    #[ApiResponse(429, 'Demasiados intentos', type: 'array{message: string}')]
    public function login(LoginRequest $request): UserResource
    {
        return UserResource::make(UserExample::make());
    }

    /**
     * Cierra la sesión.
     */
    public function logout(): Response
    {
        return response()->noContent();
    }
}
