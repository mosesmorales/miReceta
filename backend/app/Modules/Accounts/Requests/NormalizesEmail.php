<?php

namespace App\Modules\Accounts\Requests;

use Illuminate\Support\Str;

/** Phones capitalize the first letter: Ana@example.com and ana@example.com are the same account. */
trait NormalizesEmail
{
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        if (is_string($email)) {
            $this->merge(['email' => Str::lower($email)]);
        }
    }
}
