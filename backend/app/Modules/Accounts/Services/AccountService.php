<?php

namespace App\Modules\Accounts\Services;

use App\Modules\Accounts\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

class AccountService
{
    /** @param array{name: string, email: string, password: string} $data */
    public function create(array $data): User
    {
        try {
            return User::create($data);
        } catch (UniqueConstraintViolationException) {
            // Two sign-ups with the same email passed validation at the same time.
            throw ValidationException::withMessages(['email' => __('validation.custom.email.unique')]);
        }
    }

    /** @param array{name?: string, theme_id?: string, font_id?: string} $changes */
    public function update(User $user, array $changes): User
    {
        $user->update($changes);

        return $user;
    }
}
