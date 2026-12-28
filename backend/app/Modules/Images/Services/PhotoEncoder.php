<?php

namespace App\Modules\Images\Services;

use Illuminate\Validation\ValidationException;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\Encoders\WebpEncoder;
use Intervention\Image\Exceptions\ImageDecoderException;
use Intervention\Image\ImageManager;

/** Draws the photo again as WebP, which leaves behind its location and any other hidden data. */
class PhotoEncoder
{
    private const int LARGE_SIDE = 1600;

    private const int SMALL_SIDE = 480;

    private const int QUALITY = 82;

    /** A small file can unpack into a huge picture. This many pixels fit in PHP's 512 MB. */
    private const int MAX_PIXELS = 40_000_000;

    /** @throws ValidationException */
    public function encode(string $path): EncodedPhoto
    {
        [$width, $height] = @getimagesize($path) ?: [0, 0];

        if ($width < 1 || $height < 1) {
            $this->reject('No pudimos leer esta foto. Prueba con otra.');
        }

        if ($width * $height > self::MAX_PIXELS) {
            $this->reject('Esta foto tiene demasiados pixeles. Prueba con una más chica.');
        }

        try {
            $image = new ImageManager(new Driver, autoOrientation: false)->decodePath($path);
        } catch (ImageDecoderException) {
            $this->reject('No pudimos leer esta foto. Prueba con otra.');
        }

        // Turned after shrinking: turning the full picture needs twice the memory.
        $image->scaleDown(self::LARGE_SIDE, self::LARGE_SIDE)->orient();
        $large = $image->encode(new WebpEncoder(self::QUALITY));
        [$width, $height] = [$image->width(), $image->height()];
        $small = $image->scaleDown(self::SMALL_SIDE, self::SMALL_SIDE)->encode(new WebpEncoder(self::QUALITY));

        return new EncodedPhoto((string) $large, (string) $small, $width, $height);
    }

    /** @throws ValidationException */
    private function reject(string $message): never
    {
        throw ValidationException::withMessages(['image' => $message]);
    }
}
