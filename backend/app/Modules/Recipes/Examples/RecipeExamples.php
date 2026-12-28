<?php

namespace App\Modules\Recipes\Examples;

use App\Modules\Recipes\Models\Ingredient;
use App\Modules\Recipes\Models\Recipe;
use App\Modules\Recipes\Models\Step;
use App\Modules\Recipes\Models\Tag;
use App\Shared\Images\ImageData;
use Illuminate\Database\Eloquent\Collection;

/** Sample answers for the contract. Phase 2 deletes this class. */
final class RecipeExamples
{
    public const string SHARE_TOKEN = 'ejemplo-conchas-de-vainilla';

    /** @return list<Recipe> */
    public static function all(): array
    {
        return [self::conchas(), self::salsa(), self::draft()];
    }

    public static function findOrFail(string $id): Recipe
    {
        return array_find(self::all(), fn (Recipe $recipe) => $recipe->id === strtolower($id)) ?? abort(404);
    }

    /** Every field filled in: groups, fractions, timer and photos. */
    public static function conchas(): Recipe
    {
        $recipe = self::recipe([
            'id' => '01kdjq5v0000000000000000r1',
            'title' => 'Conchas de vainilla',
            'description' => 'Pan dulce suave con costra crujiente.',
            'category' => 'pan',
            'servings' => 12,
            'prep_minutes' => 40,
            'cook_minutes' => 20,
            'difficulty' => 'media',
            'theme_id' => 'conchita',
            'font_id' => 'pasteleria',
            'cover_image_id' => '01kdjq5v0000000000000000m1',
            'is_favorite' => true,
            'share_token' => self::SHARE_TOKEN,
            'version' => 3,
        ], [
            ['Para la masa', 'Harina de trigo', 500, 'g', 'Cernida'],
            ['Para la masa', 'Leche tibia', 0.75, 'taza', null],
            ['Para la masa', 'Huevo', 2, 'pieza', null],
            ['Para la costra', 'Azúcar glass', 0.667, 'taza', null],
            ['Para la costra', 'Vainilla', 1.5, 'cucharadita', null],
            ['Para la costra', 'Sal', null, 'pizca', null],
        ], [
            ['Mezcla la harina, la leche y los huevos.', null, null],
            ['Amasa hasta que la masa quede lisa.', 600, '01kdjq5v0000000000000000m2'],
            ['Cubre cada bolita con la costra y marca las líneas.', null, null],
            ['Hornea a 180 °C hasta que doren.', 1200, null],
        ], ['Pan dulce' => 'pan-dulce', 'Domingo' => 'domingo']);
        $recipe->images = [self::image(1), self::image(2)];

        return $recipe;
    }

    /** No photos, no groups, and the theme and font of the account. */
    private static function salsa(): Recipe
    {
        return self::recipe([
            'id' => '01kdjq5v0000000000000000r2',
            'title' => 'Salsa verde de molcajete',
            'description' => '',
            'category' => 'salsa',
            'servings' => 6,
            'prep_minutes' => 15,
            'cook_minutes' => 0,
            'difficulty' => 'facil',
        ], [
            [null, 'Tomate verde', 0.5, 'kg', null],
            [null, 'Chile serrano', 3, 'pieza', 'O más, si te gusta picosa'],
            [null, 'Sal', null, 'al gusto', null],
        ], [
            ['Asa los tomates y los chiles.', 480, null],
            ['Muele todo en el molcajete y agrega sal.', null, null],
        ], []);
    }

    /** What POST /recipes returns. */
    public static function draft(): Recipe
    {
        return self::recipe(['id' => '01kdjq5v0000000000000000r3'], [], [], []);
    }

    public static function image(int $number): ImageData
    {
        return new ImageData(
            id: "01kdjq5v0000000000000000m{$number}",
            urlLarge: "https://example.com/recipe-images/{$number}-1600.webp",
            urlSmall: "https://example.com/recipe-images/{$number}-480.webp",
            width: 1600,
            height: 1200,
            position: $number,
        );
    }

    /** @return Collection<int, Tag> */
    public static function tags(): Collection
    {
        return self::conchas()->tags;
    }

    /**
     * @param  array<string, mixed>  $fields
     * @param  list<array{string|null, string, float|int|null, string|null, string|null}>  $ingredients
     * @param  list<array{string, int|null, string|null}>  $steps
     * @param  array<string, string>  $tags
     */
    private static function recipe(array $fields, array $ingredients, array $steps, array $tags): Recipe
    {
        $recipe = (new Recipe)->forceFill($fields + [
            'created_at' => '2026-12-28T18:00:00Z',
            'updated_at' => '2026-12-28T19:00:00Z',
        ]);

        $recipe->setRelation('ingredients', new Collection(array_map(
            fn (array $row, int $index) => new Ingredient([
                'position' => $index + 1,
                'group_name' => $row[0],
                'name' => $row[1],
                'quantity' => $row[2],
                'unit' => $row[3],
                'note' => $row[4],
            ]),
            $ingredients,
            array_keys($ingredients),
        )));
        $recipe->setRelation('steps', new Collection(array_map(
            fn (array $row, int $index) => new Step([
                'position' => $index + 1,
                'text' => $row[0],
                'timer_seconds' => $row[1],
                'image_id' => $row[2],
            ]),
            $steps,
            array_keys($steps),
        )));
        $recipe->setRelation('tags', new Collection(array_map(
            fn (string $slug, string $name) => new Tag(['name' => $name, 'slug' => $slug]),
            $tags,
            array_keys($tags),
        )));

        return $recipe;
    }
}
