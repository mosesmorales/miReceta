<?php

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Cache::store('file')->forget('health:storage'));

it('reports ok and leaves no file behind', function () {
    $disk = Storage::fake('s3');

    $this->getJson('/api/health')
        ->assertOk()
        ->assertJson(['status' => 'ok', 'checks' => ['database' => 'ok', 'storage' => 'ok']])
        ->assertJsonPath('database_version', fn (string $version) => str_starts_with($version, '18'));

    expect($disk->allFiles())->toBeEmpty();
});

it('writes to the bucket only once while the result is cached', function () {
    Storage::fake('s3');
    $this->getJson('/api/health')->assertOk();

    Storage::shouldReceive('disk')->never();
    $this->getJson('/api/health')->assertOk();
});

it('answers 503 without details when the bucket fails', function () {
    Storage::shouldReceive('disk')->andThrow(new RuntimeException('secret detail'));

    $this->getJson('/api/health')
        ->assertServiceUnavailable()
        ->assertJsonPath('checks', ['database' => 'ok', 'storage' => 'error'])
        ->assertDontSee('secret detail');
});

it('answers 503 without details when the database fails', function () {
    Storage::fake('s3');
    DB::shouldReceive('selectOne')->andThrow(new RuntimeException('secret detail'));

    $this->getJson('/api/health')
        ->assertServiceUnavailable()
        ->assertJsonPath('checks', ['database' => 'error', 'storage' => 'ok'])
        ->assertDontSee('secret detail');
});

it('does not depend on the session', function () {
    Storage::fake('s3');
    config(['session.driver' => 'database', 'session.table' => 'missing']);

    $this->getJson('/api/health', ['Referer' => 'http://localhost/'])->assertOk();
});
