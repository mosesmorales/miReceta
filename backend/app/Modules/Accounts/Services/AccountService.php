<?php

namespace App\Modules\Accounts\Services;

use App\Modules\Accounts\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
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

    /** @param array{name?: string, theme_id?: string, font_id?: string, theme_chosen?: bool} $changes */
    public function update(User $user, array $changes): User
    {
        $user->fill(Arr::except($changes, 'theme_chosen'));

        if (isset($changes['theme_chosen'])) {
            $user->theme_chosen_at ??= now();
        }

        $user->save();

        return $user;
    }

    /** The other sessions end on their next request: Sanctum compares the password they started with. */
    public function changePassword(User $user, string $password): void
    {
        $user->update(['password' => $password]);
    }
}
