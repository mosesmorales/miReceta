<?php

namespace App\Modules\Recipes\Models;

use App\Modules\Recipes\Enums\Category;
use App\Modules\Recipes\Enums\Difficulty;
use App\Modules\Recipes\Policies\RecipePolicy;
use App\Shared\Enums\FontId;
use App\Shared\Enums\ThemeId;
use App\Shared\Images\ImageData;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;

/**
 * @property string $id
 * @property string $user_id
 * @property string $title
 * @property string $description
 * @property Category|null $category
 * @property int $servings
 * @property int|null $prep_minutes
 * @property int|null $cook_minutes
 * @property Difficulty|null $difficulty
 * @property ThemeId|null $theme_id
 * @property FontId|null $font_id
 * @property string|null $cover_image_id
 * @property bool $is_favorite
 * @property string|null $share_token
 * @property int $version
 * @property Carbon $created_at
 * @property Carbon $updated_at
 * @property-read Collection<int, Ingredient> $ingredients
 * @property-read Collection<int, Step> $steps
 * @property-read Collection<int, Tag> $tags
 */
#[UsePolicy(RecipePolicy::class)]
class Recipe extends Model
{
    use HasUlids, SoftDeletes;

    protected $fillable = [
        'title', 'description', 'category', 'servings', 'prep_minutes', 'cook_minutes',
        'difficulty', 'theme_id', 'font_id', 'cover_image_id',
    ];

    protected $attributes = [
        'title' => '', 'description' => '', 'servings' => 4, 'is_favorite' => false, 'version' => 1,
    ];

    /**
     * Not a relation: photos belong to the Images module, so its service fills this in.
     *
     * @var list<ImageData>
     */
    public array $images = [];

    /** @return HasMany<Ingredient, $this> */
    public function ingredients(): HasMany
    {
        return $this->hasMany(Ingredient::class)->orderBy('position');
    }

    /** @return HasMany<Step, $this> */
    public function steps(): HasMany
    {
        return $this->hasMany(Step::class)->orderBy('position');
    }

    /** @return BelongsToMany<Tag, $this> */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class)->withTimestamps()->orderBy('slug');
    }

    public function image(?string $id): ?ImageData
    {
        return array_find($this->images, fn (ImageData $image) => $image->id === $id);
    }

    /**
     * Every route with {recipe} passes the policy here, before validating anything. A recipe of
     * another account gets the same 404 as one that does not exist.
     */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        $recipe = parent::resolveRouteBinding($value, $field);

        return $recipe instanceof self && Gate::allows('manage', $recipe) ? $recipe : null;
    }

    protected function casts(): array
    {
        return [
            'category' => Category::class,
            'difficulty' => Difficulty::class,
            'theme_id' => ThemeId::class,
            'font_id' => FontId::class,
            'is_favorite' => 'boolean',
        ];
    }
}
