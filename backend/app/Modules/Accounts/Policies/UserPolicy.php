<?php

namespace App\Modules\Accounts\Policies;

use App\Modules\Accounts\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_admin;
    }

    /** Admin accounts are out of reach from the panel, so nobody can delete themselves or lock out another admin. */
    public function manage(User $user, User $account): bool
    {
        return $user->is_admin && ! $account->is_admin;
    }
}
