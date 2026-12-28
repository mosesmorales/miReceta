<?php

namespace App\Modules\Images\Services;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** The two files of each photo in the bucket. */
class ImageFiles
{
    // The name of a photo never gets other contents, so browsers can keep it for a year.
    private const array OPTIONS = [
        'ContentType' => 'image/webp',
        'CacheControl' => 'public, max-age=31536000, immutable',
    ];

    /**
     * Random names. Anyone with a public link can see them, so they carry no internal ids.
     *
     * @return array{key_large: string, key_small: string}
     */
    public function newKeys(): array
    {
        $name = 'photos/'.Str::random(40);

        return ['key_large' => "{$name}-1600.webp", 'key_small' => "{$name}-480.webp"];
    }

    public function put(string $key, string $contents): void
    {
        $this->disk()->put($key, $contents, self::OPTIONS);
    }

    public function copy(string $from, string $to): void
    {
        $this->disk()->copy($from, $to);
    }

    /**
     * A failure is only reported: by now the photo is gone for the account.
     *
     * @param  list<string>  $keys
     */
    public function delete(array $keys): void
    {
        foreach ($keys as $key) {
            rescue(fn () => $this->disk()->delete($key));
        }
    }

    public function url(string $key): string
    {
        return Storage::disk('s3')->url($key);
    }

    private function disk(): Filesystem
    {
        return Storage::disk('s3');
    }
}
