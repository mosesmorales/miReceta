<?php

namespace App\Shared\Health;

use Illuminate\Http\JsonResponse;

class HealthController
{
    /**
     * Revisa la app, la base de datos y el almacén de fotos.
     */
    public function __invoke(HealthService $health): JsonResponse
    {
        $report = $health->check();

        return response()->json($report, $report['status'] === 'ok' ? 200 : 503);
    }
}
