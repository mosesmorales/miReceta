<?php

namespace App\Modules\Accounts;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AccountsServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));

        // Someone who found the session open and guesses the current password.
        RateLimiter::for('password', fn (Request $request) => Limit::perMinute(5)->by((string) $request->user()?->getAuthIdentifier()));

        RateLimiter::for('login', function (Request $request) {
            $email = $request->input('email');
            $email = is_string($email) ? Str::lower($email) : '';

            return [
                Limit::perMinute(5)->by("email-ip:{$email}|{$request->ip()}"),
                // Someone who tries many accounts.
                Limit::perMinute(20)->by("ip:{$request->ip()}"),
                // Someone who changes address on every guess. It also holds back the owner,
                // so it is wider and short.
                Limit::perMinutes(15, 20)->by("email:{$email}"),
            ];
        });
    }
}
