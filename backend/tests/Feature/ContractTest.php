<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Recipes\Examples\RecipeExamples;
use Illuminate\Http\UploadedFile;

// Phase 2 replaces the sample answers; these tests describe the published contract.

const RECIPE_ID = '01kdjq5v0000000000000000r1';

function signedIn(): User
{
    return User::create(['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123']);
}

/** @return array<string, mixed> */
function savePayload(): array
{
    return [
        'version' => 3, 'title' => '', 'description' => null, 'category' => null, 'servings' => 4,
        'prep_minutes' => null, 'cook_minutes' => null, 'difficulty' => null, 'theme_id' => null,
        'font_id' => null, 'cover_image_id' => null,
        'ingredients' => [
            ['group_name' => null, 'name' => 'Sal', 'quantity' => null, 'unit' => 'al gusto', 'note' => null],
        ],
        'steps' => [['text' => 'Mezcla.', 'timer_seconds' => null, 'image_id' => null]],
        'tags' => ['Pan dulce'],
    ];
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

it('lists the pantry by cursor and accepts favorite=true', function () {
    $this->actingAs(signedIn())->getJson('/api/recipes?favorite=true&category=pan&search=&tag=domingo')
        ->assertOk()
        ->assertJsonCount(3, 'data')
        ->assertJsonPath('data.0.cover_image.position', 1)
        ->assertJsonPath('data.1.cover_image', null)
        ->assertJsonPath('meta.next_cursor', null)
        ->assertJsonMissingPath('data.0.ingredients');
    $this->getJson('/api/recipes?favorite=maybe&category=pizza')->assertJsonValidationErrors(['favorite', 'category']);
});

it('returns a full recipe with numeric quantities', function () {
    $this->actingAs(signedIn())->getJson('/api/recipes/'.RECIPE_ID)
        ->assertOk()
        ->assertJsonPath('data.ingredients.1.quantity', 0.75)
        ->assertJsonPath('data.ingredients.5.quantity', null)
        ->assertJsonPath('data.steps.1.image_id', '01kdjq5v0000000000000000m2')
        ->assertJsonPath('data.version', 3);
    $this->getJson('/api/recipes/01kdjq5v0000000000000000zz')->assertNotFound();
});

it('creates an empty draft and duplicates', function () {
    $this->actingAs(signedIn())->postJson('/api/recipes')
        ->assertCreated()->assertJsonPath('data.title', '')->assertJsonPath('data.version', 1);
    $this->postJson('/api/recipes/'.RECIPE_ID.'/duplicate')
        ->assertCreated()->assertJsonPath('data.share_token', null)->assertJsonPath('data.is_favorite', false);
});

it('saves with the current version and answers 409 with an old one', function () {
    $this->actingAs(signedIn())->putJson('/api/recipes/'.RECIPE_ID, savePayload())
        ->assertOk()->assertJsonPath('data.version', 4);
    $this->putJson('/api/recipes/'.RECIPE_ID, ['version' => 2] + savePayload())
        ->assertConflict()->assertJsonStructure(['message']);
});

it('rejects an incomplete or oversized save', function () {
    $ingredient = savePayload()['ingredients'][0];
    unset($ingredient['unit']);

    $this->actingAs(signedIn())->putJson('/api/recipes/'.RECIPE_ID, [
        'ingredients' => [$ingredient],
        'steps' => array_fill(0, 41, savePayload()['steps'][0]),
    ])->assertJsonValidationErrors(['version', 'title', 'servings', 'tags', 'ingredients.0.unit', 'steps']);
});

it('marks favorites, shares and deletes', function () {
    $this->actingAs(signedIn())->putJson('/api/recipes/'.RECIPE_ID.'/favorite', ['is_favorite' => false])
        ->assertOk()->assertJsonPath('data.is_favorite', false);
    $this->postJson('/api/recipes/'.RECIPE_ID.'/share')
        ->assertOk()->assertExactJson(['data' => ['share_token' => RecipeExamples::SHARE_TOKEN]]);
    $this->deleteJson('/api/recipes/'.RECIPE_ID.'/share')->assertNoContent();
    $this->deleteJson('/api/recipes/'.RECIPE_ID)->assertNoContent();
    $this->getJson('/api/tags')->assertOk()->assertJsonPath('data.0.slug', 'domingo');
});

it('shows a shared recipe without a session and without internal ids', function () {
    $response = $this->getJson('/api/shared/'.RecipeExamples::SHARE_TOKEN)
        ->assertOk()
        ->assertJsonPath('data.theme_id', 'conchita')
        ->assertJsonPath('data.steps.0.image', null)
        ->assertJsonPath('data.steps.1.image.width', 1600);

    expect($response->getContent())->not->toContain('01kdjq5v')->not->toContain('@');

    $this->getJson('/api/shared/otro')->assertNotFound();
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
