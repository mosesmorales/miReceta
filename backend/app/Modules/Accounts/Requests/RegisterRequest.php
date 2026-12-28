<?php

namespace App\Modules\Accounts\Requests;

use App\Modules\Accounts\Models\User;
use App\Modules\Accounts\Rules\BcryptPassword;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    use NormalizesEmail;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            // Entre 8 y 72 caracteres. Los acentos y la ñ cuentan doble.
            'password' => ['required', 'string', 'min:8', 'max:72', new BcryptPassword],
        ];
    }
}
