<?php

namespace App\Modules\Accounts\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * Placeholder so config/auth.php resolves. BACKEND adds the table, fields and casts.
 */
class User extends Authenticatable
{
    use HasUlids;

    protected $hidden = ['password', 'remember_token'];
}
