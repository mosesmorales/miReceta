<?php

namespace App\Modules\Accounts\Models;

use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $name
 * @property string $email
 * @property string $password
 * @property ThemeId $theme_id
 * @property FontId $font_id
 * @property Carbon|null $theme_chosen_at
 */
class User extends Authenticatable
{
    use HasUlids;

    protected $fillable = ['name', 'email', 'password', 'theme_id', 'font_id'];

    protected $hidden = ['password'];

    protected $attributes = ['theme_id' => ThemeId::Aesthetic->value, 'font_id' => FontId::Elegante->value];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'theme_id' => ThemeId::class,
            'font_id' => FontId::class,
            'theme_chosen_at' => 'datetime',
        ];
    }
}
