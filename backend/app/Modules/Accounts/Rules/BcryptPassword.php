<?php

namespace App\Modules\Accounts\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Bcrypt ignores everything after byte 72 (an "ñ" takes two) and rejects null bytes. */
class BcryptPassword implements ValidationRule
{
    private const int MAX_BYTES = 72;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        if (strlen($value) > self::MAX_BYTES) {
            $fail('validation.custom.password.too_long')->translate();
        } elseif (str_contains($value, "\0")) {
            $fail('validation.not_regex')->translate();
        }
    }
}
