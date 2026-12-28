<?php

use App\Modules\Recipes\Models\Recipe;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

require_once __DIR__.'/helpers.php';

beforeEach(fn () => Storage::fake('s3'));

/** @return list<string> */
function titles(string $query = ''): array
{
    return test()->getJson("/api/recipes?{$query}")->assertOk()->json('data.*.title');
}

it('lists only the recipes of the account, newest first', function () {
    $user = cook();
    recipeOf($user, ['title' => 'Vieja']);
    $new = recipeOf($user, ['title' => 'Nueva']);
    recipeOf(cook('beto'), ['title' => 'Ajena']);
    $cover = photoOf($new);
    $new->update(['cover_image_id' => $cover->id]);

    $this->actingAs($user)->getJson('/api/recipes')
        ->assertOk()
        ->assertJsonPath('data.*.title', ['Nueva', 'Vieja'])
        ->assertJsonPath('data.0.cover_image.id', $cover->id)
        ->assertJsonPath('data.1.cover_image', null)
        ->assertJsonPath('meta.next_cursor', null)
        ->assertJsonMissingPath('data.0.ingredients');
});

it('searches the title without accents, capitals or wildcards', function () {
    $user = cook();
    foreach (['Pay de LIMÓN', 'Piña colada', 'Salsa 100% verde', "Cafe\u{301} de olla"] as $title) {
        recipeOf($user, ['title' => $title]);
    }
    $this->actingAs($user);

    expect(titles('search=limon'))->toBe(['Pay de LIMÓN'])
        ->and(titles('search='.urlencode('LÍMÓN')))->toBe(['Pay de LIMÓN'])
        ->and(titles('search=pina'))->toBe(['Piña colada'])
        ->and(titles('search='.urlencode('café')))->toBe(["Cafe\u{301} de olla"])
        ->and(titles('search='.urlencode('0% v')))->toBe(['Salsa 100% verde'])
        ->and(titles('search='.urlencode('%')))->toBe(['Salsa 100% verde'])
        ->and(titles('search=_'))->toBe([])
        ->and(titles('search='))->toHaveCount(4);
});

it('combines the filters', function () {
    $user = cook();
    $this->actingAs($user);
    $save = fn (array $fields, array $payload) => $this->putJson(
        '/api/recipes/'.recipeOf($user, $fields)->id,
        savePayload($payload),
    )->assertOk();
    $save(['is_favorite' => true], ['title' => 'Conchas', 'category' => 'pan', 'tags' => ['Domingo']]);
    $save([], ['title' => 'Bolillo', 'category' => 'pan', 'tags' => ['Domingo', 'Rápido']]);
    $save(['is_favorite' => true], ['title' => 'Flan', 'category' => 'postre', 'tags' => []]);

    expect(titles('category=pan'))->toBe(['Bolillo', 'Conchas'])
        ->and(titles('tag=rapido'))->toBe(['Bolillo'])
        ->and(titles('favorite=true'))->toBe(['Flan', 'Conchas'])
        ->and(titles('favorite=false'))->toHaveCount(3)
        ->and(titles('favorite=true&category=pan&tag=domingo&search=con'))->toBe(['Conchas'])
        ->and(titles('tag=no-existe'))->toBe([]);
    $this->getJson('/api/recipes?favorite=maybe&category=pizza')->assertJsonValidationErrors(['favorite', 'category']);
});

it('walks the pages with the cursor and keeps the filters', function () {
    $user = cook();
    foreach (range(1, 30) as $number) {
        recipeOf($user, ['title' => "Pan {$number}"]);
    }
    recipeOf($user, ['title' => 'Flan']);

    $first = $this->actingAs($user)->getJson('/api/recipes?search=pan')->assertJsonCount(24, 'data');
    expect($first->json('links.next'))->toContain('search=pan');

    $second = $this->getJson('/api/recipes?search=pan&cursor='.$first->json('meta.next_cursor'))
        ->assertJsonCount(6, 'data')->assertJsonPath('meta.next_cursor', null);
    expect([...$first->json('data.*.title'), ...$second->json('data.*.title')])
        ->toBe(array_map(fn (int $number) => "Pan {$number}", range(30, 1)));
});

it('uses the same number of queries for one recipe or many', function () {
    $user = cook();
    $this->actingAs($user);
    $count = function (): int {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/recipes')->assertOk();

        return count(DB::getQueryLog());
    };
    recipeOf($user);
    $one = $count();
    Recipe::query()->fillAndInsert(array_fill(0, 10, ['user_id' => $user->id]));

    expect($count())->toBe($one);
});

it('lists the tags in use, in alphabetical order', function () {
    $user = cook();
    $recipe = recipeOf($user);
    $this->actingAs($user)->putJson("/api/recipes/{$recipe->id}", savePayload(['tags' => ['Rápido', 'Ácido', 'Borrador']]));
    $this->putJson("/api/recipes/{$recipe->id}", savePayload(['version' => 2, 'tags' => ['Rápido', 'Ácido', 'Domingo']]));

    $this->getJson('/api/tags')->assertOk()->assertJsonPath('data.*.name', ['Ácido', 'Domingo', 'Rápido']);
    $this->actingAs(cook('beto'))->getJson('/api/tags')->assertOk()->assertExactJson(['data' => []]);
});
