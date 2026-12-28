<?php

namespace App\Modules\Images\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadImageRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // JPEG, PNG o WebP de hasta 4 MB.
            'image' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp', 'max:4096'],
        ];
    }

    public function photoPath(): string
    {
        return (string) $this->file('image')?->getRealPath();
    }
}
