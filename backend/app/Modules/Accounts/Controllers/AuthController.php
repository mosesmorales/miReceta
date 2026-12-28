<?php

namespace App\Modules\Accounts\Controllers;

use App\Modules\Accounts\Requests\LoginRequest;
use App\Modules\Accounts\Requests\RegisterRequest;
use App\Modules\Accounts\Resources\UserResource;
use App\Modules\Accounts\Services\AccountService;
use App\Modules\Accounts\Services\SessionService;
use Dedoc\Scramble\Attributes\Group;
use Dedoc\Scramble\Attributes\Response as ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

#[Group('Accounts')]
class AuthController
{
    public function __construct(
        private readonly AccountService $accounts,
        private readonly SessionService $sessions,
    ) {}

    /**
     * Crea la cuenta e inicia sesión.
     */
    #[ApiResponse(429, 'Demasiados intentos', type: 'array{message: string}')]
    public function register(RegisterRequest $request): JsonResponse
    {
        /** @var array{name: string, email: string, password: string} $data */
        $data = $request->validated();
        $user = $this->accounts->create($data);
        $this->sessions->open($user);

        return UserResource::make($user)->response()->setStatusCode(201);
    }

    /**
     * Inicia sesión.
     *
     * Si el correo o la contraseña no coinciden, responde 422 con el error en `email`.
     */
    #[ApiResponse(429, 'Demasiados intentos', type: 'array{message: string}')]
    public function login(LoginRequest $request): UserResource
    {
        /** @var array{email: string, password: string} $credentials */
        $credentials = $request->validated();

        return UserResource::make($this->sessions->openWithPassword($credentials));
    }

    /**
     * Cierra la sesión.
     */
    public function logout(): Response
    {
        $this->sessions->close();

        return response()->noContent();
    }
}
