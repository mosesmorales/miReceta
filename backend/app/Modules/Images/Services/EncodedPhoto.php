<?php

namespace App\Modules\Images\Services;

/** A photo as WebP in its two sizes. */
final readonly class EncodedPhoto
{
    public function __construct(
        public string $large,
        public string $small,
        public int $width,
        public int $height,
    ) {}

    public function bytes(): int
    {
        return strlen($this->large) + strlen($this->small);
    }
}
