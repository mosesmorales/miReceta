<?php

namespace App\Modules\Accounts\Models;

use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * @property string $id
 * @property string $name
 * @property string $email
 * @property string $password
 * @property ThemeId $theme_id
 * @property FontId $font_id
 */
class User extends Authenticatable
{
    use HasUlids;

    protected $fillable = ['name', 'email', 'password', 'theme_id', 'font_id'];

    protected $hidden = ['password'];

    protected $attributes = ['theme_id' => ThemeId::Fresita->value, 'font_id' => FontId::Redondita->value];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'theme_id' => ThemeId::class,
            'font_id' => FontId::class,
        ];
    }
}
