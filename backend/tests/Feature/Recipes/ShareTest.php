<?php

use App\Modules\Recipes\Services\RecipeAccess;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

require_once __DIR__.'/helpers.php';

beforeEach(fn () => Storage::fake('s3'));

it('turns the link on and off', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $uri = "/api/recipes/{$recipe->id}/share";

    $token = $this->actingAs($user)->postJson($uri)->assertOk()->json('data.share_token');
    expect($token)->toHaveLength(32);
    $this->postJson($uri)->assertExactJson(['data' => ['share_token' => $token]]);
    $this->getJson("/api/recipes/{$recipe->id}")
        ->assertJsonPath('data.share_token', $token)->assertJsonPath('data.version', 1);
    $this->getJson("/api/shared/{$token}")->assertOk();

    $this->deleteJson($uri)->assertNoContent();
    $this->deleteJson($uri)->assertNoContent();
    $this->getJson("/api/shared/{$token}")->assertNotFound();

    // Turning it on again does not bring the old link back.
    expect($this->postJson($uri)->json('data.share_token'))->not->toBe($token);
    $this->getJson("/api/shared/{$token}")->assertNotFound();
});

it('shows a shared recipe without a session, account data or ids', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $photo = photoOf($recipe);
    $payload = savePayload(['cover_image_id' => $photo->id]);
    $payload['steps'][1]['image_id'] = $photo->id;
    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", $payload)->assertOk();
    $token = $this->postJson("/api/recipes/{$recipe->id}/share")->json('data.share_token');
    Auth::forgetGuards();

    $response = $this->getJson("/api/shared/{$token}")
        ->assertOk()
        ->assertJsonPath('data.title', 'Conchas')
        ->assertJsonPath('data.theme_id', 'conchita')
        ->assertJsonPath('data.font_id', 'pasteleria')
        ->assertJsonPath('data.cover_image.width', 1600)
        ->assertJsonPath('data.steps.0.image', null)
        ->assertJsonPath('data.steps.1.image.width', 1600)
        ->assertJsonCount(2, 'data.ingredients');

    expect($response->getContent())
        ->not->toContain($user->id)->not->toContain($recipe->id)->not->toContain($photo->id)
        ->not->toContain($user->email)->not->toContain($token);
});

it('uses the theme and font of the account when the recipe has none', function () {
    $user = cook();
    $user->update(['theme_id' => 'moras', 'font_id' => 'maquina']);
    recipeOf($user, ['share_token' => 'abc']);

    $this->getJson('/api/shared/abc')
        ->assertOk()->assertJsonPath('data.theme_id', 'moras')->assertJsonPath('data.font_id', 'maquina');
    $this->getJson('/api/shared/otro')->assertNotFound();
    $this->getJson('/api/shared/%00')->assertNotFound();
});

it('lets other modules check the owner of a recipe', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $access = app(RecipeAccess::class);

    $access->ensureOwned($user->id, $recipe->id);
    $access->lockOwned($user->id, $recipe->id);

    expect(fn () => $access->ensureOwned(cook('beto')->id, $recipe->id))->toThrow(ModelNotFoundException::class);
    $recipe->delete();
    expect(fn () => $access->lockOwned($user->id, $recipe->id))->toThrow(ModelNotFoundException::class);
});
