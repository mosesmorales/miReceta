<?php

namespace App\Modules\Accounts\Services;

use App\Modules\Accounts\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Session;
use Illuminate\Validation\ValidationException;

/** Opens and closes the cookie session. The guard changes the session id on every sign-in. */
class SessionService
{
    public function open(User $user): void
    {
        Auth::guard('web')->login($user);
    }

    /** @param array{email: string, password: string} $credentials */
    public function openWithPassword(array $credentials): User
    {
        $guard = Auth::guard('web');

        if (! $guard->attempt($credentials)) {
            // The same answer for an unknown email and for a wrong password.
            throw ValidationException::withMessages(['email' => __('auth.failed')]);
        }

        /** @var User */
        return $guard->user();
    }

    public function close(): void
    {
        Auth::guard('web')->logout();
        Session::invalidate();
        Session::regenerateToken();
    }
}
