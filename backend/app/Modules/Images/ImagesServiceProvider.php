<?php

namespace App\Modules\Images;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class ImagesServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // For every route that adds photos to the bucket. The limits per recipe and per account do
        // not count what was deleted or sent to the trash, so alone they would not stop a script.
        RateLimiter::for('photos', function (Request $request) {
            $userId = $request->user()?->getAuthIdentifier();

            return [
                Limit::perMinute(30)->by("minute:{$userId}"),
                Limit::perDay(500)->by("day:{$userId}"),
            ];
        });
    }
}
