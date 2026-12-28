<?php

namespace App\Modules\Accounts\Examples;

use App\Modules\Accounts\Models\User;

/** Sample answers for the contract. Phase 2 deletes this class. */
final class UserExample
{
    public static function make(): User
    {
        return (new User)->forceFill([
            'id' => '01kdjq5v0000000000000000a1',
            'name' => 'Lupita',
            'email' => 'lupita@example.com',
        ]);
    }
}
