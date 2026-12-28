<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Images\Models\Image;
use App\Modules\Recipes\Models\Recipe;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

function storedRecipe(): Recipe
{
    $user = User::create(['name' => 'Ana', 'email' => 'ana@example.com', 'password' => 'secret-123']);
    $recipe = (new Recipe)->forceFill(['user_id' => $user->id]);
    $recipe->save();

    return $recipe;
}

it('stores a full recipe and reads it back typed', function () {
    $recipe = storedRecipe();
    $recipe->ingredients()->create(['position' => 1, 'name' => 'Leche', 'quantity' => 0.3333, 'unit' => 'taza']);
    $recipe->tags()->save($recipe->tags()->make(['name' => 'Pan'])->forceFill(['user_id' => $recipe->user_id, 'slug' => 'pan']));

    $fresh = Recipe::findOrFail($recipe->id);

    expect($fresh->ingredients->sole()->quantity)->toBe(0.333)
        ->and($fresh->tags->sole()->slug)->toBe('pan')
        ->and($fresh->category)->toBeNull()
        ->and($fresh->servings)->toBe(4)
        ->and($fresh->version)->toBe(1);
});

it('empties the cover and the step when their photo is deleted', function () {
    $recipe = storedRecipe();
    $image = (new Image)->forceFill([
        'user_id' => $recipe->user_id, 'recipe_id' => $recipe->id, 'key_large' => 'a', 'key_small' => 'b',
        'width' => 1, 'height' => 1, 'bytes' => 1, 'position' => 1,
    ]);
    $image->save();
    $recipe->update(['cover_image_id' => $image->id]);
    $recipe->steps()->create(['position' => 1, 'text' => 'Mezcla.', 'image_id' => $image->id]);

    $image->delete();

    expect($recipe->refresh()->cover_image_id)->toBeNull()
        ->and($recipe->steps->sole()->image_id)->toBeNull();
});

it('deletes everything a deleted account owned', function () {
    $recipe = storedRecipe();
    $recipe->steps()->create(['position' => 1, 'text' => 'Mezcla.']);

    User::findOrFail($recipe->user_id)->delete();

    expect(DB::table('recipes')->count())->toBe(0)->and(DB::table('steps')->count())->toBe(0);
});

it('does not repeat a tag slug in the same account', function () {
    $userId = storedRecipe()->user_id;
    $row = fn (string $id) => ['id' => $id, 'user_id' => $userId, 'name' => 'Pan', 'slug' => 'pan'];

    DB::table('tags')->insert($row('01kdjq5v0000000000000000t1'));
    DB::table('tags')->insert($row('01kdjq5v0000000000000000t2'));
})->throws(UniqueConstraintViolationException::class);
