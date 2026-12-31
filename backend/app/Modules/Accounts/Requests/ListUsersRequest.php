<?php

namespace App\Modules\Accounts\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ListUsersRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // Busca en el nombre y el correo.
            'search' => ['nullable', 'string', 'max:100'],
            // El next_cursor de la página anterior.
            'cursor' => ['nullable', 'string'],
        ];
    }
}
