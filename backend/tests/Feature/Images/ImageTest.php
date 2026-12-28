<?php

use App\Modules\Accounts\Models\User;
use App\Modules\Images\Models\Image;
use App\Modules\Images\Services\ImageGallery;
use App\Modules\Recipes\Models\Recipe;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->disk = Storage::fake('s3');
    $this->user = photoUser('ana@example.com');
    $this->recipe = photoRecipe($this->user);
    $this->uri = "/api/recipes/{$this->recipe->id}/images";
    $this->actingAs($this->user);
});

function photoUser(string $email): User
{
    return User::create(['name' => 'Ana', 'email' => $email, 'password' => 'secret-123']);
}

function photoRecipe(User $user): Recipe
{
    $recipe = (new Recipe)->forceFill(['user_id' => $user->id]);
    $recipe->save();

    return $recipe;
}

/** A real file: the fake ones report the type of their name, not of their content. */
function photoFile(string $contents, string $name = 'foto.jpg'): UploadedFile
{
    $path = (string) tempnam(sys_get_temp_dir(), 'photo');
    file_put_contents($path, $contents);

    return new UploadedFile($path, $name, 'image/jpeg', test: true);
}

/** Left half red, right half blue. */
function photoContents(int $width, int $height, string $format = 'jpeg'): string
{
    $image = imagecreatetruecolor($width, $height);
    imagefilledrectangle($image, 0, 0, intdiv($width, 2), $height, 0xFF0000);
    imagefilledrectangle($image, intdiv($width, 2), 0, $width, $height, 0x0000FF);
    ob_start();
    match ($format) {
        'jpeg' => imagejpeg($image),
        'png' => imagepng($image),
        'webp' => imagewebp($image),
    };

    return (string) ob_get_clean();
}

/** A JPEG like a phone's: lying down, with the turn and the place in its EXIF. */
function phonePhoto(): string
{
    $jpeg = photoContents(2000, 1000);
    $ifd0 = pack('n', 2)
        .pack('nnNnn', 0x0112, 3, 1, 6, 0) // Orientation: turn 90° clockwise.
        .pack('nnNN', 0x8825, 4, 1, 38)    // Where the GPS block starts.
        .pack('N', 0);
    $gps = pack('n', 1).pack('nnN', 0x0001, 2, 2)."N\0\0\0".pack('N', 0);
    $exif = "Exif\0\0MM\0*".pack('N', 8).$ifd0.$gps;

    return substr($jpeg, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);
}

it('stores a photo as WebP in two sizes', function (string $format) {
    $response = $this->postJson($this->uri, ['image' => photoFile(photoContents(2000, 1000, $format))])
        ->assertCreated()
        ->assertExactJsonStructure(['data' => ['id', 'url_large', 'url_small', 'width', 'height', 'position']])
        ->assertJsonPath('data.width', 1600)
        ->assertJsonPath('data.height', 800)
        ->assertJsonPath('data.position', 1);

    $image = Image::query()->sole();
    [$large, $small] = [$this->disk->get($image->key_large), $this->disk->get($image->key_small)];

    expect(getimagesizefromstring($large))->toMatchArray([0 => 1600, 1 => 800, 'mime' => 'image/webp'])
        ->and(getimagesizefromstring($small))->toMatchArray([0 => 480, 1 => 240, 'mime' => 'image/webp'])
        ->and($image->user_id)->toBe($this->user->id)
        ->and($image->recipe_id)->toBe($this->recipe->id)
        ->and($image->bytes)->toBe(strlen($large) + strlen($small))
        ->and($response->json('data.url_large'))->toEndWith($image->key_large)
        ->and($response->json('data.url_small'))->toEndWith($image->key_small)
        ->and($image->key_large)->not->toContain($image->id)->not->toContain($this->recipe->id);
})->with(['jpeg', 'png', 'webp']);

it('does not enlarge a small photo', function () {
    $this->postJson($this->uri, ['image' => photoFile(photoContents(300, 200))])
        ->assertCreated()->assertJsonPath('data.width', 300)->assertJsonPath('data.height', 200);
});

it('turns a phone photo upright and removes its location', function () {
    $source = phonePhoto();
    expect(exif_read_data('data://image/jpeg;base64,'.base64_encode($source)))->toHaveKeys(['Orientation', 'GPSLatitudeRef']);

    $this->postJson($this->uri, ['image' => photoFile($source)])
        ->assertCreated()->assertJsonPath('data.width', 800)->assertJsonPath('data.height', 1600);

    $contents = $this->disk->get(Image::query()->sole()->key_large);
    $image = imagecreatefromstring($contents);

    // The left half, red, ends up on top.
    expect(imagecolorat($image, 400, 200) >> 16 & 0xFF)->toBeGreaterThan(200)
        ->and(imagecolorat($image, 400, 1400) & 0xFF)->toBeGreaterThan(200)
        ->and($contents)->not->toContain('Exif')->not->toContain('EXIF');
});

it('rejects what is not a photo and stores nothing', function (Closure $file) {
    $this->postJson($this->uri, ['image' => $file()])->assertJsonValidationErrors('image');

    expect(Image::query()->count())->toBe(0)->and($this->disk->allFiles())->toBeEmpty();
})->with([
    'an SVG named .jpg' => fn () => photoFile('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    'a GIF' => fn () => photoFile("GIF89a\x01\0\x01\0\0\0\0;"),
    'a JPEG header and nothing else' => fn () => photoFile("\xFF\xD8\xFF\xE0\0\x10JFIF\0\x01\x01\0\0\x01\0\x01\0\0<?php echo 1;"),
    'a PNG with its picture missing' => fn () => photoFile(substr(photoContents(50, 50, 'png'), 0, 40)),
    'more than 4 MB' => fn () => photoFile(photoContents(50, 50).str_repeat('x', 4096 * 1024)),
    'a small file with a huge picture' => fn () => photoFile(
        "\x89PNG\r\n\x1A\n\0\0\0\rIHDR".($ihdr = pack('NN', 30000, 30000)."\x08\x02\0\0\0").pack('N', crc32('IHDR'.$ihdr))
    ),
    'no file' => fn () => null,
]);

it('accepts 8 photos per recipe and no more', function () {
    foreach (range(1, 8) as $position) {
        $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])
            ->assertCreated()->assertJsonPath('data.position', $position);
    }

    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertJsonValidationErrors('image');

    expect($this->disk->allFiles())->toHaveCount(16);
});

it('limits the photos per minute of one account', function () {
    // Without a photo each answer is quick, and it counts the same.
    foreach (range(1, 30) as $_) {
        $this->postJson($this->uri)->assertUnprocessable();
    }

    $this->postJson($this->uri)->assertTooManyRequests()->assertHeader('Retry-After');
    // Duplicating copies photos, so it shares the limit.
    $this->postJson("/api/recipes/{$this->recipe->id}/duplicate")->assertTooManyRequests();
    $this->getJson('/api/recipes')->assertOk();

    $other = photoUser('eva@example.com');
    $this->actingAs($other)->postJson('/api/recipes/'.photoRecipe($other)->id.'/images')->assertUnprocessable();
});

it('limits the photos per day of one account', function () {
    foreach (range(1, 17) as $_) {
        foreach (range(1, 30) as $_) {
            $last = $this->postJson($this->uri);
        }
        $this->travel(61)->seconds();
    }

    $last->assertTooManyRequests();
    $this->postJson($this->uri)->assertTooManyRequests();
    $this->travel(1)->days();
    $this->postJson($this->uri)->assertUnprocessable();
});

it('puts a new photo last after deleting one in the middle', function () {
    foreach (range(1, 3) as $_) {
        $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertCreated();
    }
    $this->deleteJson('/api/images/'.Image::query()->where('position', 2)->sole()->id)->assertNoContent();

    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertJsonPath('data.position', 4);
});

it('deletes the photo and its files', function () {
    $id = $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->json('data.id');
    $this->recipe->update(['cover_image_id' => $id]);

    $this->deleteJson("/api/images/{$id}")->assertNoContent();

    expect($this->disk->allFiles())->toBeEmpty()
        ->and($this->recipe->refresh()->cover_image_id)->toBeNull()
        ->and($this->recipe->version)->toBe(1);
    $this->deleteJson("/api/images/{$id}")->assertNotFound();
});

it('hides the recipes and photos of other accounts', function () {
    $id = $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->json('data.id');

    $this->actingAs(photoUser('eva@example.com'));
    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertNotFound();
    $this->deleteJson("/api/images/{$id}")->assertNotFound();

    expect(Image::query()->count())->toBe(1)->and($this->disk->allFiles())->toHaveCount(2);
});

it('answers 404 for a recipe in the trash', function () {
    $id = $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->json('data.id');
    $this->recipe->delete();

    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertNotFound();
    $this->deleteJson("/api/images/{$id}")->assertNotFound();

    expect($this->disk->allFiles())->toHaveCount(2);
});

it('leaves no row or file behind when the bucket fails halfway', function () {
    $disk = Mockery::mock(FilesystemAdapter::class);
    $disk->shouldReceive('put')->once()->ordered()->andReturnTrue();
    $disk->shouldReceive('put')->once()->ordered()->andThrow(new RuntimeException('bucket down'));
    $disk->shouldReceive('delete')->twice()->andReturnTrue();
    Storage::set('s3', $disk);

    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertServerError();

    expect(Image::query()->count())->toBe(0);
});

it('groups the photos by recipe and in order', function () {
    foreach (range(1, 2) as $_) {
        $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertCreated();
    }
    $empty = photoRecipe($this->user);

    $galleries = app(ImageGallery::class)->forRecipes([$this->recipe->id, $empty->id]);

    expect($galleries)->toHaveKeys([$this->recipe->id])->toHaveCount(1)
        ->and(array_column($galleries[$this->recipe->id], 'position'))->toBe([1, 2]);
});

it('copies the photos of a recipe to another', function () {
    $id = $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->json('data.id');
    $target = photoRecipe($this->user);

    $ids = app(ImageGallery::class)->copy($this->user->id, $this->recipe->id, $target->id);

    $copy = Image::query()->where('recipe_id', $target->id)->sole();
    expect($ids)->toBe([$id => $copy->id])->and($this->disk->allFiles())->toHaveCount(4);

    // Each copy lives on its own.
    $this->deleteJson("/api/images/{$id}")->assertNoContent();
    $this->disk->assertExists([$copy->key_large, $copy->key_small]);
});

it('deletes the copied files when the caller rolls back', function () {
    $this->postJson($this->uri, ['image' => photoFile(photoContents(20, 20))])->assertCreated();
    $target = photoRecipe($this->user);

    expect(fn () => DB::transaction(function () use ($target): void {
        app(ImageGallery::class)->copy($this->user->id, $this->recipe->id, $target->id);
        expect($this->disk->allFiles())->toHaveCount(4);

        throw new RuntimeException('duplicate failed');
    }))->toThrow(RuntimeException::class, 'duplicate failed');

    expect($this->disk->allFiles())->toHaveCount(2)->and(Image::query()->count())->toBe(1);
});
