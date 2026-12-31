<?php

namespace App\Modules\Accounts\Controllers;

use App\Modules\Accounts\Models\User;
use App\Modules\Accounts\Requests\ListUsersRequest;
use App\Modules\Accounts\Resources\AdminUserResource;
use App\Modules\Accounts\Services\AccountAdministration;
use Dedoc\Scramble\Attributes\Group;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/** The routes ask UserPolicy. */
#[Group('Admin')]
class AdminUserController
{
    public function __construct(private readonly AccountAdministration $accounts) {}

    /**
     * Las cuentas, de la más nueva a la más vieja.
     *
     * Solo para administradores.
     */
    public function index(ListUsersRequest $request): AnonymousResourceCollection
    {
        return AdminUserResource::collection($this->accounts->page($request->validated('search')));
    }

    /**
     * Cambia la contraseña de una cuenta por una al azar.
     *
     * Es la única vez que se puede ver. Cierra las sesiones abiertas de esa cuenta. Solo para
     * administradores, y no funciona con la cuenta de otro administrador.
     */
    public function resetPassword(User $user): JsonResponse
    {
        return response()->json(['data' => ['password' => $this->accounts->resetPassword($user)]]);
    }

    /**
     * Borra una cuenta para siempre, con sus recetas y fotos.
     *
     * Solo para administradores, y no funciona con la cuenta de un administrador.
     */
    public function destroy(User $user): Response
    {
        $this->accounts->delete($user);

        return response()->noContent();
    }
}
