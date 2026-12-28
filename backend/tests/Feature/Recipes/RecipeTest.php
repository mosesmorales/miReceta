<?php

use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Services\RecipeService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

require_once __DIR__.'/helpers.php';

beforeEach(fn () => Storage::fake('s3'));

it('creates an empty draft', function () {
    $this->actingAs(cook())->postJson('/api/recipes')
        ->assertCreated()
        ->assertJsonPath('data.title', '')
        ->assertJsonPath('data.servings', 4)
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.is_favorite', false)
        ->assertJsonPath('data.category', null)
        ->assertJsonPath('data.ingredients', []);
});

it('saves the whole recipe and reads it back the same', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $photo = photoOf($recipe);
    $payload = savePayload(['cover_image_id' => $photo->id]);
    $payload['steps'][1]['image_id'] = $photo->id;

    $saved = $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", $payload)->assertOk();
    $saved
        ->assertJsonPath('data.version', 2)
        ->assertJsonPath('data.cover_image_id', $photo->id)
        ->assertJsonPath('data.images.0.id', $photo->id)
        ->assertJsonPath('data.ingredients.0.quantity', 0.667)
        ->assertJsonPath('data.ingredients.1.quantity', null)
        ->assertJsonPath('data.steps', $payload['steps'])
        ->assertJsonPath('data.tags', [
            ['name' => 'Domingo', 'slug' => 'domingo'],
            ['name' => 'Pan dulce', 'slug' => 'pan-dulce'],
        ]);

    expect($this->getJson("/api/recipes/{$recipe->id}")->assertOk()->json())->toBe($saved->json());
});

it('replaces the lists and accepts an unfinished draft', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", savePayload())->assertOk();

    $this->putJson("/api/recipes/{$recipe->id}", savePayload([
        'version' => 2, 'title' => '', 'description' => null, 'category' => null, 'prep_minutes' => null,
        'cook_minutes' => null, 'difficulty' => null, 'theme_id' => null, 'font_id' => null,
        'ingredients' => [], 'steps' => [], 'tags' => [],
    ]))
        ->assertOk()
        ->assertJsonPath('data.title', '')
        ->assertJsonPath('data.description', '')
        ->assertJsonPath('data.ingredients', [])
        ->assertJsonPath('data.steps', [])
        ->assertJsonPath('data.tags', []);

    expect(DB::table('ingredients')->count())->toBe(0)->and(DB::table('steps')->count())->toBe(0);
});

it('answers 409 to an old version and saves nothing', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $uri = "/api/recipes/{$recipe->id}";
    $this->actingAs($user)->putJson($uri, savePayload(['title' => 'Primera']))->assertOk();

    $this->putJson($uri, savePayload(['title' => 'Segunda', 'ingredients' => []]))
        ->assertConflict()->assertJsonStructure(['message']);

    $this->getJson($uri)
        ->assertJsonPath('data.title', 'Primera')
        ->assertJsonPath('data.version', 2)
        ->assertJsonCount(2, 'data.ingredients');
});

it('rejects photos of another recipe', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $photo = photoOf(recipeOf($user));
    $payload = savePayload(['cover_image_id' => $photo->id]);
    $payload['steps'][1]['image_id'] = $photo->id;

    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", $payload)
        ->assertJsonValidationErrors(['cover_image_id', 'steps.1.image_id'])
        ->assertJsonMissingValidationErrors('steps.0.image_id');
    expect($recipe->refresh()->version)->toBe(1);
});

it('rejects an incomplete or oversized save', function () {
    $user = cook();
    $payload = savePayload();
    unset($payload['ingredients'][0]['unit']);

    $this->actingAs($user)->putJson('/api/recipes/'.recipeOf($user)->id, [
        'ingredients' => $payload['ingredients'],
        'steps' => array_fill(0, 41, $payload['steps'][0]),
    ])->assertJsonValidationErrors(['version', 'title', 'servings', 'tags', 'ingredients.0.unit', 'steps']);
});

it('reuses the tags of the account', function () {
    $user = cook();
    $first = recipeOf($user);
    $second = recipeOf($user);
    $this->actingAs($user)
        ->putJson("/api/recipes/{$first->id}", savePayload(['tags' => ['Pan dulce', 'pan  DULCE', '🍰', '🍓']]))
        ->assertOk()->assertJsonCount(3, 'data.tags');
    $this->putJson("/api/recipes/{$second->id}", savePayload(['tags' => ['PAN DULCE']]))
        ->assertOk()->assertJsonPath('data.tags', [['name' => 'Pan dulce', 'slug' => 'pan-dulce']]);

    expect(DB::table('tags')->count())->toBe(3);

    // Another account gets its own.
    $other = cook('beto');
    $this->actingAs($other)->putJson('/api/recipes/'.recipeOf($other)->id, savePayload(['tags' => ['Pan dulce']]))->assertOk();
    expect(DB::table('tags')->count())->toBe(4);
});

it('sends the recipe to the trash', function () {
    $user = cook();
    $recipe = recipeOf($user, ['share_token' => 'abc']);
    $uri = "/api/recipes/{$recipe->id}";

    $this->actingAs($user)->deleteJson($uri)->assertNoContent();

    $this->getJson($uri)->assertNotFound();
    $this->getJson('/api/recipes')->assertJsonCount(0, 'data');
    $this->getJson('/api/shared/abc')->assertNotFound();
    expect(Recipe::withTrashed()->count())->toBe(1);
});

it('deletes the photos of a deleted recipe and no others', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $photos = [photoOf($recipe), photoOf($recipe, 2)];
    $recipe->update(['cover_image_id' => $photos[0]->id]);
    $kept = photoOf(recipeOf($user));

    $this->actingAs($user)->deleteJson("/api/recipes/{$recipe->id}")->assertNoContent();

    expect(DB::table('images')->pluck('id')->all())->toBe([$kept->id])
        ->and(Storage::disk('s3')->allFiles())->toEqualCanonicalizing([$kept->key_large, $kept->key_small]);
});

it('keeps the recipe and its photos when deleting fails', function () {
    $user = cook();
    $recipe = recipeOf($user);
    photoOf($recipe);

    expect(fn () => DB::transaction(function () use ($recipe): void {
        app(RecipeService::class)->delete($recipe);

        throw new RuntimeException('commit failed');
    }))->toThrow(RuntimeException::class, 'commit failed');

    expect(Recipe::count())->toBe(1)
        ->and(DB::table('images')->count())->toBe(1)
        ->and(Storage::disk('s3')->allFiles())->toHaveCount(2);
});

it('duplicates everything except the link, the favorite and the version', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $photos = [photoOf($recipe), photoOf($recipe, 2)];
    $payload = savePayload(['cover_image_id' => $photos[1]->id]);
    $payload['steps'][0]['image_id'] = $photos[0]->id;
    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", $payload)->assertOk();
    $this->putJson("/api/recipes/{$recipe->id}/favorite", ['is_favorite' => true])->assertOk();
    $this->postJson("/api/recipes/{$recipe->id}/share")->assertOk();
    $original = $this->getJson("/api/recipes/{$recipe->id}")->json('data');

    $copy = $this->postJson("/api/recipes/{$recipe->id}/duplicate")->assertCreated()
        ->assertJsonPath('data.version', 1)
        ->assertJsonPath('data.is_favorite', false)
        ->assertJsonPath('data.share_token', null)
        ->json('data');

    $same = ['title', 'description', 'category', 'servings', 'difficulty', 'theme_id', 'font_id', 'ingredients', 'tags'];
    foreach ($same as $field) {
        expect($copy[$field])->toBe($original[$field]);
    }

    expect($copy['id'])->not->toBe($original['id'])
        ->and($copy['images'])->toHaveCount(2)
        ->and($copy['cover_image_id'])->toBe($copy['images'][1]['id'])
        ->and($copy['steps'][0]['image_id'])->toBe($copy['images'][0]['id'])
        ->and($copy['steps'][1])->toBe($original['steps'][1])
        ->and($copy['images'][0]['id'])->not->toBe($original['images'][0]['id'])
        ->and($copy['images'][0]['url_large'])->not->toBe($original['images'][0]['url_large'])
        ->and(Storage::disk('s3')->allFiles())->toHaveCount(8);

    // The original did not change.
    expect($this->getJson("/api/recipes/{$recipe->id}")->json('data'))->toBe($original);
});

it('stops at 300 recipes, without counting the trash', function () {
    $user = cook();
    Recipe::query()->fillAndInsert(array_fill(0, 299, ['user_id' => $user->id]));
    recipeOf($user)->delete();
    recipeOf(cook('beto'));

    $id = $this->actingAs($user)->postJson('/api/recipes')->assertCreated()->json('data.id');
    $this->postJson('/api/recipes')->assertJsonValidationErrors('recipe');
    $this->postJson("/api/recipes/{$id}/duplicate")->assertJsonValidationErrors('recipe');
});

it('marks a favorite without changing the version or the date', function () {
    $user = cook();
    $recipe = recipeOf($user, ['updated_at' => '2026-01-01T00:00:00Z']);
    photoOf($recipe);

    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}/favorite", ['is_favorite' => true])
        ->assertOk()
        ->assertJsonPath('data.is_favorite', true)
        ->assertJsonPath('data.updated_at', '2026-01-01T00:00:00.000000Z');
    expect($recipe->refresh()->version)->toBe(1)->and($recipe->is_favorite)->toBeTrue();

    $this->putJson("/api/recipes/{$recipe->id}/favorite", ['is_favorite' => false])
        ->assertJsonPath('data.is_favorite', false);
    $this->putJson("/api/recipes/{$recipe->id}/favorite", [])->assertJsonValidationErrors('is_favorite');
});

it('hides the recipes of other accounts in every route', function (string $method, string $path) {
    $recipe = recipeOf(cook(), ['title' => 'Secreta', 'share_token' => 'abc']);
    $before = $recipe->refresh()->getAttributes();

    // Without a body: the answer is 404 before looking at what was sent.
    $this->actingAs(cook('beto'))->json($method, "/api/recipes/{$recipe->id}{$path}")->assertNotFound();

    expect($recipe->refresh()->getAttributes())->toBe($before)->and(Recipe::count())->toBe(1);
})->with([
    ['GET', ''], ['PUT', ''], ['DELETE', ''], ['POST', '/duplicate'], ['PUT', '/favorite'],
    ['POST', '/share'], ['DELETE', '/share'],
]);
