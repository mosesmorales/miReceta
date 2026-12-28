<?php

use Dedoc\Scramble\Http\Middleware\RestrictedDocsAccess;

// Only what differs from Scramble's defaults.
return [
    // The published contract is contracts/openapi.json. The site does not serve docs.
    'middleware' => ['web', RestrictedDocsAccess::class],
];
