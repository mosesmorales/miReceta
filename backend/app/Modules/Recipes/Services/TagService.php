<?php

namespace App\Modules\Recipes\Services;

use App\Modules\Recipes\Models\Tag;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

final class TagService
{
    /** Same limit as the `tag` filter in ListRecipesRequest. */
    private const int MAX_SLUG = 60;

    /**
     * Only the tags on some recipe outside the trash: the others would filter to nothing.
     *
     * @return Collection<int, Tag>
     */
    public function inUse(string $userId): Collection
    {
        return Tag::query()->where('user_id', $userId)->whereHas('recipes')->orderBy('slug')->get();
    }

    /**
     * "Pan dulce" and "pan  DULCE" are the same tag.
     *
     * @param  list<string>  $names
     * @return list<string> the ids
     */
    public function findOrCreate(string $userId, array $names): array
    {
        $rows = [];
        foreach ($names as $name) {
            $name = Str::squish($name);
            $slug = $this->slug($name);
            $rows[$slug] ??= ['user_id' => $userId, 'name' => $name, 'slug' => $slug];
        }

        if ($rows === []) {
            return [];
        }

        // Always in the same order, so two saves at once cannot block each other.
        ksort($rows, SORT_STRING);
        Tag::query()->fillAndInsertOrIgnore(array_values($rows));

        return array_values(Tag::query()
            ->where('user_id', $userId)
            ->whereIn('slug', array_column($rows, 'slug'))
            ->pluck('id')
            ->all());
    }

    private function slug(string $name): string
    {
        $slug = Str::slug($name, language: 'es');

        // An emoji or a symbol leaves nothing to build a slug from.
        return Str::substr($slug === '' ? Str::lower($name) : $slug, 0, self::MAX_SLUG);
    }
}
