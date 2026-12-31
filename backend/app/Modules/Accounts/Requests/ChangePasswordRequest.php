<?php

namespace App\Modules\Accounts\Requests;

use App\Modules\Accounts\Rules\BcryptPassword;
use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'current_password' => ['required', 'string', 'current_password'],
            // Entre 8 y 72 caracteres. Los acentos y la ñ cuentan doble.
            'password' => ['required', 'string', 'min:8', 'max:72', new BcryptPassword],
        ];
    }
}
