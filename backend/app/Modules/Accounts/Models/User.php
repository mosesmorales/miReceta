<?php

namespace App\Modules\Accounts\Models;

use App\Modules\Accounts\Policies\UserPolicy;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Casts\Attribute;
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
 * @property bool $is_admin
 * @property Carbon $created_at
 */
#[UsePolicy(UserPolicy::class)]
class User extends Authenticatable
{
    use HasUlids;

    protected $fillable = ['name', 'email', 'password', 'theme_id', 'font_id'];

    protected $hidden = ['password'];

    protected $attributes = ['theme_id' => ThemeId::Aesthetic->value, 'font_id' => FontId::Elegante->value];

    /** Recipes belong to another module, so AccountAdministration fills this in. */
    public int $recipeCount = 0;

    /**
     * False also in a new account, which has not read the default of the column, and while the
     * column does not exist yet in a deployment.
     *
     * @return Attribute<bool, never>
     */
    protected function isAdmin(): Attribute
    {
        return Attribute::get(fn (mixed $value) => (bool) $value);
    }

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
