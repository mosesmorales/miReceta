<?php

use App\Modules\Accounts\AccountsServiceProvider;
use App\Modules\Images\ImagesServiceProvider;
use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    AccountsServiceProvider::class,
    ImagesServiceProvider::class,
];
