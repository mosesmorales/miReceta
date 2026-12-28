<?php

use App\Modules\Accounts\Models\User;
use Illuminate\Http\UploadedFile;

// Phase 2 replaces the sample answers; these tests describe the published contract.

const RECIPE_ID = '01kdjq5v0000000000000000r1';

function signedIn(): User
{
    return User::create(['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123']);
}

it('answers 401 in JSON without a session', function (string $method, string $uri) {
    // Without an Accept header, like a plain browser visit.
    $this->call($method, "/api{$uri}")->assertUnauthorized()->assertJsonStructure(['message']);
})->with([
    ['POST', '/auth/logout'],
    ['GET', '/me'],
    ['PATCH', '/me'],
    ['GET', '/recipes'],
    ['POST', '/recipes'],
    ['GET', '/recipes/'.RECIPE_ID],
    ['PUT', '/recipes/'.RECIPE_ID],
    ['DELETE', '/recipes/'.RECIPE_ID],
    ['POST', '/recipes/'.RECIPE_ID.'/duplicate'],
    ['PUT', '/recipes/'.RECIPE_ID.'/favorite'],
    ['POST', '/recipes/'.RECIPE_ID.'/share'],
    ['DELETE', '/recipes/'.RECIPE_ID.'/share'],
    ['POST', '/recipes/'.RECIPE_ID.'/images'],
    ['DELETE', '/images/01kdjq5v0000000000000000m1'],
    ['GET', '/tags'],
]);

it('returns the account in register, login and me', function () {
    $fields = ['data' => ['id', 'name', 'email', 'theme_id', 'font_id']];

    $this->postJson('/api/auth/register', ['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123'])
        ->assertCreated()->assertExactJsonStructure($fields);
    $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'secret-123'])
        ->assertOk()->assertExactJsonStructure($fields);
    $this->actingAs(signedIn())->getJson('/api/me')
        ->assertOk()->assertExactJsonStructure($fields);
});

it('limits sign-in attempts', function () {
    foreach (range(1, 10) as $_) {
        $this->postJson('/api/auth/login')->assertUnprocessable();
    }

    $this->postJson('/api/auth/login')->assertTooManyRequests();
});

it('changes only the account fields that arrive', function () {
    $this->actingAs(signedIn())->patchJson('/api/me', ['theme_id' => 'moras'])
        ->assertOk()->assertJsonPath('data.theme_id', 'moras')->assertJsonPath('data.font_id', 'redondita');
    $this->patchJson('/api/me', ['theme_id' => 'neon'])->assertJsonValidationErrors('theme_id');
});

it('accepts real photos and rejects the rest', function () {
    $uri = '/api/recipes/'.RECIPE_ID.'/images';

    $this->actingAs(signedIn())->post($uri, ['image' => UploadedFile::fake()->image('foto.jpg')])
        ->assertCreated()->assertJsonPath('data.position', 3);

    // A real file: the fake ones report the type of their name, not of their content.
    $path = tempnam(sys_get_temp_dir(), 'svg');
    file_put_contents($path, '<svg xmlns="http://www.w3.org/2000/svg"/>');
    $this->postJson($uri, ['image' => new UploadedFile($path, 'foto.jpg', 'image/jpeg', test: true)])
        ->assertJsonValidationErrors('image');
    $this->postJson($uri, ['image' => UploadedFile::fake()->image('foto.jpg')->size(4097)])
        ->assertJsonValidationErrors('image');
    $this->deleteJson('/api/images/01kdjq5v0000000000000000m1')->assertNoContent();
});
