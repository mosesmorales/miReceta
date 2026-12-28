<?php

namespace App\Shared\Health;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class HealthService
{
    /** The endpoint is public, so each container writes to the bucket at most this often. */
    private const int STORAGE_CHECK_TTL_SECONDS = 600;

    /**
     * @return array{
     *     status: 'ok'|'error',
     *     checks: array{database: 'ok'|'error', storage: 'ok'|'error'},
     *     database_version: string|null,
     *     database_time: string|null,
     * }
     */
    public function check(): array
    {
        $database = $this->databaseInfo();
        $storageWorks = $this->storageWorks();

        return [
            'status' => $database !== null && $storageWorks ? 'ok' : 'error',
            'checks' => [
                'database' => $database !== null ? 'ok' : 'error',
                'storage' => $storageWorks ? 'ok' : 'error',
            ],
            'database_version' => $database['version'] ?? null,
            'database_time' => $database['time'] ?? null,
        ];
    }

    /**
     * @return array{version: string, time: string}|null
     */
    private function databaseInfo(): ?array
    {
        try {
            /** @var object{version: string, time: string} $row */
            $row = DB::selectOne(
                "select current_setting('server_version') as version,
                    to_char(now() at time zone 'utc', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') as time"
            );

            return ['version' => $row->version, 'time' => $row->time];
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    private function storageWorks(): bool
    {
        try {
            // A failure throws and is not cached, so recovery shows up right away.
            return Cache::store('file')->remember(
                'health:storage',
                self::STORAGE_CHECK_TTL_SECONDS,
                $this->roundTripStorage(...),
            );
        } catch (Throwable $e) {
            report($e);

            return false;
        }
    }

    /** Uploads a small file, reads it back and deletes it. */
    private function roundTripStorage(): bool
    {
        $disk = Storage::disk('s3');
        $path = 'health/'.Str::ulid().'.txt';
        $contents = Str::random(32);

        $disk->put($path, $contents);

        try {
            if ($disk->get($path) !== $contents) {
                throw new RuntimeException('The storage bucket returned different contents.');
            }
        } finally {
            $disk->delete($path);
        }

        return true;
    }
}
