<?php

namespace App\Modules\Accounts\Services;

use App\Modules\Accounts\Models\User;
use App\Modules\Images\Services\ImageGallery;
use App\Modules\Recipes\Services\RecipeAccess;
use Illuminate\Contracts\Pagination\CursorPaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/** What an admin does with the accounts of others. It does not check who asks. */
final readonly class AccountAdministration
{
    private const int PER_PAGE = 50;

    // Without the ones that look alike (0 and o, 1, l and i): people copy it from a message.
    private const string PASSWORD_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';

    public function __construct(private RecipeAccess $recipes, private ImageGallery $gallery) {}

    /** @return CursorPaginator<int, User> */
    public function page(?string $search): CursorPaginator
    {
        $page = User::query()
            ->when($search, fn (Builder $query, string $search) => $query->whereRaw(
                "strpos(lower(name || ' ' || email), lower(?::text)) > 0",
                [$search],
            ))
            // Newest first: the ULID starts with the creation time.
            ->orderByDesc('id')
            ->cursorPaginate(self::PER_PAGE)
            ->withQueryString();

        $users = $page->items();
        $counts = $this->recipes->countByAccount(array_map(fn (User $user) => $user->id, array_values($users)));
        foreach ($users as $user) {
            $user->recipeCount = $counts[$user->id] ?? 0;
        }

        return $page;
    }

    /**
     * Gives the account a random password. Its open sessions end on their next request, because
     * Sanctum compares the password they started with.
     *
     * @return string The only copy: the database keeps just the hash.
     */
    public function resetPassword(User $user): string
    {
        $groups = [];
        for ($group = 0; $group < 3; $group++) {
            $groups[] = implode('', array_map(
                fn () => self::PASSWORD_LETTERS[random_int(0, strlen(self::PASSWORD_LETTERS) - 1)],
                range(1, 4),
            ));
        }
        $password = implode('-', $groups);
        $user->update(['password' => $password]);

        return $password;
    }

    /** For good, with its recipes, photos and public links. */
    public function delete(User $user): void
    {
        // It tries again if an upload in progress locks the same rows in the other order.
        DB::transaction(function () use ($user): void {
            // An upload that has not been saved waits here. Then it finds no account and deletes its files.
            User::query()->lockForUpdate()->findOrFail($user->id);
            $this->gallery->deleteAllOfAccount($user->id);
            // The database deletes the recipes and the tags along with the account.
            User::query()->whereKey($user->id)->delete();
        }, attempts: 3);
    }
}
