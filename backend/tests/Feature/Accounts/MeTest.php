<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Accounts\Services\AccountAppearance;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

beforeEach(function () {
    $this->user = User::create(['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123']);
    $this->other = User::create(['name' => 'Beto', 'email' => 'beto@example.com', 'password' => 'secret-123']);
    $this->actingAs($this->user);
});

it('shows only the account with the session', function () {
    $this->getJson('/api/me')->assertOk()->assertExactJson(['data' => [
        'id' => $this->user->id, 'name' => 'Ana', 'email' => 'ana@example.com',
        'theme_id' => 'aesthetic', 'font_id' => 'elegante', 'theme_chosen' => false, 'is_admin' => false,
    ]]);
});

it('saves only the fields that arrive', function () {
    $this->patchJson('/api/me', ['theme_id' => 'moras'])
        ->assertOk()->assertJsonPath('data.theme_id', 'moras')->assertJsonPath('data.font_id', 'elegante');
    $this->patchJson('/api/me', ['name' => 'Ana María', 'font_id' => 'caricatura'])->assertOk();

    expect($this->user->refresh())
        ->name->toBe('Ana María')->theme_id->toBe(ThemeId::Moras)->font_id->toBe(FontId::Caricatura)
        ->and($this->other->refresh())->name->toBe('Beto')->theme_id->toBe(ThemeId::Aesthetic);
});

it('does not change the email, the password or the id', function () {
    $before = $this->user->refresh()->getAttributes();

    $this->patchJson('/api/me', ['email' => 'x@example.com', 'password' => 'another-123', 'id' => $this->other->id])
        ->assertOk();

    expect($this->user->refresh()->getAttributes())->toBe($before);
});

it('remembers that the person already answered which theme they want', function () {
    $this->patchJson('/api/me', ['theme_id' => 'moras'])->assertOk()->assertJsonPath('data.theme_chosen', false);
    $this->patchJson('/api/me', ['theme_chosen' => true])
        ->assertOk()->assertJsonPath('data.theme_chosen', true)->assertJsonPath('data.theme_id', 'moras');
    $answeredAt = $this->user->refresh()->theme_chosen_at;

    $this->travel(1)->days();
    $this->patchJson('/api/me', ['theme_id' => 'matcha', 'theme_chosen' => true])
        ->assertOk()->assertJsonPath('data.theme_id', 'matcha');

    expect($this->user->refresh()->theme_chosen_at)->toEqual($answeredAt)
        ->and($this->other->refresh()->theme_chosen_at)->toBeNull();
});

it('does not accept going back to unanswered', function (mixed $value) {
    $this->patchJson('/api/me', ['theme_chosen' => $value])->assertJsonValidationErrors('theme_chosen');
})->with([false, null, 'yes']);

it('still works while the column does not exist', function () {
    Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['theme_chosen_at', 'is_admin']));
    $this->actingAs(User::findOrFail($this->user->id));

    $this->getJson('/api/me')->assertOk()->assertJsonPath('data.theme_chosen', false)->assertJsonPath('data.is_admin', false);
    $this->patchJson('/api/me', ['theme_id' => 'moras'])->assertOk()->assertJsonPath('data.theme_id', 'moras');
});

it('rejects a theme or a font that does not exist', function () {
    $this->patchJson('/api/me', ['theme_id' => 'neon', 'font_id' => null, 'name' => ''])
        ->assertJsonValidationErrors(['theme_id' => 'El valor elegido en tema no es válido.', 'font_id', 'name']);
});

it('tells other modules the theme and font of an account', function () {
    $this->other->update(['theme_id' => ThemeId::Matcha, 'font_id' => FontId::Cuaderno]);
    $appearance = app(AccountAppearance::class);

    expect($appearance->themeFor($this->other->id))->toBe(ThemeId::Matcha)
        ->and($appearance->fontFor($this->other->id))->toBe(FontId::Cuaderno);
});

it('changes the password only with the current one, and stays signed in', function () {
    $this->withHeader('Origin', 'http://localhost');
    Auth::forgetGuards();
    $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'secret-123'])->assertOk();

    $this->putJson('/api/me/password', ['current_password' => 'wrong-123', 'password' => 'another-123'])
        ->assertJsonValidationErrors(['current_password' => 'La contraseña no es correcta.']);
    $this->putJson('/api/me/password', ['current_password' => 'secret-123', 'password' => 'corta'])
        ->assertJsonValidationErrors('password');
    expect(Hash::check('secret-123', $this->user->refresh()->password))->toBeTrue();

    $this->putJson('/api/me/password', ['current_password' => 'secret-123', 'password' => 'another-123'])->assertNoContent();
    Auth::forgetGuards();
    $this->getJson('/api/me')->assertOk();

    expect(Hash::check('another-123', $this->user->refresh()->password))->toBeTrue()
        ->and(Hash::check('secret-123', $this->other->refresh()->password))->toBeTrue();
});

it('limits the guesses of the current password', function () {
    foreach (range(1, 5) as $ignored) {
        $this->putJson('/api/me/password', ['current_password' => 'wrong-123', 'password' => 'another-123'])->assertUnprocessable();
    }

    $this->putJson('/api/me/password', ['current_password' => 'secret-123', 'password' => 'another-123'])->assertTooManyRequests();
});
