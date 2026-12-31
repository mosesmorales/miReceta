<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Images\Models\Image;
use App\Modules\Recipes\Models\Recipe;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

require_once __DIR__.'/../Recipes/helpers.php';

beforeEach(function () {
    Storage::fake('s3');
    // Sanctum only opens a session for requests that come from the site.
    $this->withHeader('Origin', 'http://localhost');
    $this->admin = cook('jefa');
    $this->admin->forceFill(['is_admin' => true])->save();
    $this->ana = cook('ana');
    $this->beto = cook('beto');
});

it('keeps everyone else out', function () {
    $this->actingAs($this->ana);

    $this->getJson('/api/admin/users')->assertForbidden();
    $this->postJson("/api/admin/users/{$this->beto->id}/password")->assertForbidden();
    $this->deleteJson("/api/admin/users/{$this->beto->id}")->assertForbidden();
    $this->deleteJson("/api/admin/users/{$this->ana->id}")->assertForbidden();
    $this->patchJson('/api/me', ['is_admin' => true])->assertOk()->assertJsonPath('data.is_admin', false);

    expect(User::count())->toBe(3)->and($this->ana->refresh()->is_admin)->toBeFalse();
});

it('lists the accounts, newest first, with their recipes', function () {
    recipeOf($this->ana);
    recipeOf($this->ana);
    recipeOf($this->ana)->delete();

    $this->actingAs($this->admin)->getJson('/api/admin/users')
        ->assertOk()
        ->assertJsonPath('data.*.name', ['beto', 'ana', 'jefa'])
        ->assertJsonPath('data.*.recipe_count', [0, 2, 0])
        ->assertJsonPath('data.*.is_admin', [false, false, true])
        ->assertExactJsonStructure([
            'data' => ['*' => ['id', 'name', 'email', 'is_admin', 'recipe_count', 'created_at']],
            'links', 'meta',
        ]);
});

it('finds an account by name or email', function (string $search, array $names) {
    $this->actingAs($this->admin)->getJson('/api/admin/users?'.http_build_query(['search' => $search]))
        ->assertOk()->assertJsonPath('data.*.name', $names);
})->with([
    ['ANA', ['ana']],
    ['beto@', ['beto']],
    ['%', []],
]);

it('goes through every account page by page', function () {
    foreach (range(1, 50) as $number) {
        cook("persona{$number}");
    }

    $first = $this->actingAs($this->admin)->getJson('/api/admin/users')->assertJsonCount(50, 'data');
    $this->getJson('/api/admin/users?cursor='.$first->json('meta.next_cursor'))
        ->assertJsonPath('data.*.name', ['beto', 'ana', 'jefa'])
        ->assertJsonPath('meta.next_cursor', null);
});

it('gives a new password and closes the sessions of the account', function () {
    $credentials = ['email' => 'ana@example.com', 'password' => 'secret-123'];
    $this->postJson('/api/auth/login', $credentials)->assertOk();
    Auth::forgetGuards();
    $this->getJson('/api/me')->assertOk();
    $session = session()->all();

    $password = $this->actingAs($this->admin)
        ->postJson("/api/admin/users/{$this->ana->id}/password")->assertOk()->json('data.password');
    expect($password)->toMatch('/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/');

    Auth::forgetGuards();
    $this->flushSession();
    $this->withSession($session)->getJson('/api/me')->assertUnauthorized();

    $this->postJson('/api/auth/login', $credentials)->assertUnprocessable();
    $this->postJson('/api/auth/login', ['password' => $password] + $credentials)->assertOk();
});

it('deletes an account with its recipes and photos, and nothing from the rest', function () {
    $recipe = recipeOf($this->ana, ['share_token' => 'abc']);
    photoOf($recipe);
    // From before deleting a recipe also deleted its photos.
    $trashed = recipeOf($this->ana);
    photoOf($trashed);
    $trashed->delete();
    $kept = photoOf(recipeOf($this->beto));

    $this->actingAs($this->admin)->deleteJson("/api/admin/users/{$this->ana->id}")->assertNoContent();

    expect(User::find($this->ana->id))->toBeNull()
        ->and(Recipe::withTrashed()->pluck('user_id')->all())->toBe([$this->beto->id])
        ->and(Image::query()->pluck('id')->all())->toBe([$kept->id])
        ->and(Storage::disk('s3')->allFiles())->toBe([$kept->key_large, $kept->key_small]);
    $this->getJson('/api/shared/abc')->assertNotFound();
    $this->deleteJson("/api/admin/users/{$this->ana->id}")->assertNotFound();
});

it('does not touch an admin account, not even your own', function () {
    $other = cook('otra');
    $other->forceFill(['is_admin' => true])->save();
    $this->actingAs($this->admin);

    foreach ([$this->admin, $other] as $account) {
        $this->postJson("/api/admin/users/{$account->id}/password")->assertForbidden();
        $this->deleteJson("/api/admin/users/{$account->id}")->assertForbidden();
    }

    expect(User::count())->toBe(4);
});
