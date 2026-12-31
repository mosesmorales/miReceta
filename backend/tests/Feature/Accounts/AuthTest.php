<?php

use App\Modules\Accounts\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

const ACCOUNT_FIELDS = ['data' => ['id', 'name', 'email', 'theme_id', 'font_id', 'theme_chosen', 'is_admin']];

// Sanctum only opens a session for requests that come from the site.
beforeEach(fn () => $this->withHeader('Origin', 'http://localhost'));

/** @return array{name: string, email: string, password: string} */
function registration(): array
{
    return ['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123'];
}

/** Forgets the account in memory, so the next request has to read it from the session. */
function nextRequest(): void
{
    Auth::forgetGuards();
}

it('registers an account and leaves it signed in', function () {
    $this->postJson('/api/auth/register', ['email' => 'Ana@Example.com'] + registration())
        ->assertCreated()
        ->assertExactJsonStructure(ACCOUNT_FIELDS)
        ->assertJsonPath('data.email', 'ana@example.com')
        ->assertJsonPath('data.theme_id', 'aesthetic')
        ->assertJsonPath('data.font_id', 'elegante')
        ->assertJsonPath('data.theme_chosen', false);

    expect(Hash::check('secret-123', User::sole()->password))->toBeTrue();

    nextRequest();
    $this->getJson('/api/me')->assertOk()->assertJsonPath('data.name', 'Ana');
});

it('ignores fields that registration does not accept', function () {
    $this->postJson('/api/auth/register', registration() + ['id' => '01kdjq5v0000000000000000a1', 'theme_id' => 'moras', 'is_admin' => true])
        ->assertCreated()->assertJsonPath('data.is_admin', false)->assertJsonPath('data.theme_id', 'aesthetic');

    expect(User::sole()->id)->not->toBe('01kdjq5v0000000000000000a1');
});

it('rejects an invalid registration with messages in Spanish', function () {
    User::create(registration());

    $this->postJson('/api/auth/register', ['name' => ' ', 'email' => 'ANA@example.com', 'password' => 'corta'])
        ->assertJsonValidationErrors([
            'name' => 'El campo nombre es obligatorio.',
            'email' => 'Ya hay una cuenta con este correo.',
            'password' => 'El campo contraseña debe tener al menos 8 caracteres.',
        ]);
    $this->postJson('/api/auth/register', ['email' => ['a'], 'password' => ['a']])
        ->assertJsonValidationErrors(['email', 'password']);

    $this->getJson('/api/me')->assertUnauthorized();
});

it('answers 422 when the same email registers twice at the same time', function () {
    User::creating(fn () => DB::table('users')->insertOrIgnore(
        ['id' => '01kdjq5v0000000000000000a1', 'password' => 'x'] + registration(),
    ));

    $this->postJson('/api/auth/register', registration())
        ->assertJsonValidationErrors(['email' => 'Ya hay una cuenta con este correo.']);
});

it('limits the password to the 72 bytes that bcrypt reads', function (string $password, bool $valid) {
    $response = $this->postJson('/api/auth/register', ['password' => $password] + registration());

    $valid ? $response->assertCreated() : $response->assertJsonValidationErrors('password');
})->with([
    '72 bytes' => [str_repeat('a', 72), true],
    '73 bytes' => [str_repeat('a', 73), false],
    '36 characters in 72 bytes' => [str_repeat('ñ', 36), true],
    '37 characters in 74 bytes' => [str_repeat('ñ', 37), false],
    'null byte' => ["secret\0-123", false],
]);

it('signs in and changes the session id', function () {
    User::create(registration());
    $this->startSession();
    $before = session()->getId();

    $this->postJson('/api/auth/login', ['email' => 'Ana@example.com', 'password' => 'secret-123'])
        ->assertOk()->assertExactJsonStructure(ACCOUNT_FIELDS);

    expect(session()->getId())->not->toBe($before);
    nextRequest();
    $this->getJson('/api/me')->assertOk();
});

it('gives the same answer for a wrong password and an unknown email', function () {
    User::create(registration());
    $error = ['email' => 'El correo o la contraseña no coinciden.'];

    $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'otra-clave'])
        ->assertUnprocessable()->assertJsonValidationErrors($error);
    $this->postJson('/api/auth/login', ['email' => 'nadie@example.com', 'password' => 'otra-clave'])
        ->assertUnprocessable()->assertJsonValidationErrors($error);
    $this->getJson('/api/me')->assertUnauthorized();
});

it('keeps the session for 30 days after the last use', function () {
    $this->freezeSecond();

    $response = $this->postJson('/api/auth/register', registration())->assertCreated();

    expect($response->getCookie(config('session.cookie'), decrypt: false)?->getExpiresTime())
        ->toBe(now()->addDays(30)->getTimestamp());
});

it('signs out', function () {
    $this->postJson('/api/auth/register', registration())->assertCreated();
    nextRequest();
    $this->postJson('/api/auth/logout')->assertNoContent();
    nextRequest();
    $this->getJson('/api/me')->assertUnauthorized();
});

it('ends the other sessions when the password changes', function () {
    $this->postJson('/api/auth/register', registration())->assertCreated();
    User::sole()->update(['password' => 'another-123']);

    nextRequest();
    $this->getJson('/api/me')->assertUnauthorized();
});

it('limits the guesses for one account without blocking the others', function () {
    $guess = fn (string $email) => $this->postJson('/api/auth/login', ['email' => $email, 'password' => 'x']);

    foreach (range(1, 5) as $_) {
        $guess('ana@example.com')->assertUnprocessable();
    }

    $guess('ANA@example.com')->assertTooManyRequests()->assertHeader('Retry-After');
    $guess('beto@example.com')->assertUnprocessable();
});

it('limits the guesses from one address across accounts', function () {
    foreach (range(1, 20) as $i) {
        $this->postJson('/api/auth/login', ['email' => "a{$i}@example.com"])->assertUnprocessable();
    }

    $this->postJson('/api/auth/login', ['email' => 'otra@example.com'])->assertTooManyRequests();
    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.7'])
        ->postJson('/api/auth/login', ['email' => 'otra@example.com'])->assertUnprocessable();
});

it('limits the guesses for one account from many addresses', function () {
    $guessFrom = fn (string $ip, string $email) => $this->withServerVariables(['REMOTE_ADDR' => $ip])
        ->postJson('/api/auth/login', ['email' => $email]);

    foreach (range(1, 20) as $i) {
        $guessFrom("203.0.113.{$i}", 'ana@example.com')->assertUnprocessable();
    }

    $guessFrom('203.0.113.21', 'ana@example.com')->assertTooManyRequests();
    $guessFrom('203.0.113.21', 'beto@example.com')->assertUnprocessable();
});

it('limits registrations from one address', function () {
    foreach (range(1, 10) as $_) {
        $this->postJson('/api/auth/register')->assertUnprocessable();
    }

    $this->postJson('/api/auth/register')->assertTooManyRequests();
});
