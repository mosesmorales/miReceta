<?php

namespace App\Shared\Images;

/** A photo as the other modules see it, without its model. */
final readonly class ImageData
{
    public function __construct(
        public string $id,
        public string $urlLarge,
        public string $urlSmall,
        public int $width,
        public int $height,
        public int $position,
    ) {}
}
