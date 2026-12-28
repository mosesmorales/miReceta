<?php

namespace App\Modules\Accounts\Services;

use App\Modules\Accounts\Models\User;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;

/** The theme and font of an account, for the modules that cannot use its model. */
class AccountAppearance
{
    public function themeFor(string $userId): ThemeId
    {
        return User::findOrFail($userId)->theme_id;
    }

    public function fontFor(string $userId): FontId
    {
        return User::findOrFail($userId)->font_id;
    }
}
