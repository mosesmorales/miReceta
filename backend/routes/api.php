<?php

use App\Modules\Accounts\Controllers\AdminUserController;
use App\Modules\Accounts\Controllers\AuthController;
use App\Modules\Accounts\Controllers\MeController;
use App\Modules\Accounts\Models\User;
use App\Modules\Images\Controllers\ImageController;
use App\Modules\Recipes\Controllers\FavoriteController;
use App\Modules\Recipes\Controllers\RecipeController;
use App\Modules\Recipes\Controllers\ShareController;
use App\Modules\Recipes\Controllers\TagController;
use App\Shared\Health\HealthController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

// Without a session, so it still answers when the sessions table fails.
Route::get('/health', HealthController::class)
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)
    ->name('health');

// The limits are in AccountsServiceProvider and ImagesServiceProvider.
Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:register')->name('auth.register');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login')->name('auth.login');

Route::get('/shared/{token}', [ShareController::class, 'show'])->name('shared.show');

Route::middleware('auth:sanctum')->whereUlid(['recipe', 'image', 'user'])->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::get('/me', [MeController::class, 'show'])->name('me.show');
    Route::patch('/me', [MeController::class, 'update'])->name('me.update');
    Route::put('/me/password', [MeController::class, 'changePassword'])->middleware('throttle:password')->name('me.password');

    Route::get('/recipes', [RecipeController::class, 'index'])->name('recipes.index');
    Route::post('/recipes', [RecipeController::class, 'store'])->name('recipes.store');
    Route::get('/recipes/{recipe}', [RecipeController::class, 'show'])->name('recipes.show');
    Route::put('/recipes/{recipe}', [RecipeController::class, 'update'])->name('recipes.update');
    Route::delete('/recipes/{recipe}', [RecipeController::class, 'destroy'])->name('recipes.destroy');
    Route::post('/recipes/{recipe}/duplicate', [RecipeController::class, 'duplicate'])->middleware('throttle:photos')->name('recipes.duplicate');
    Route::put('/recipes/{recipe}/favorite', [FavoriteController::class, 'update'])->name('recipes.favorite');
    Route::post('/recipes/{recipe}/share', [ShareController::class, 'store'])->name('recipes.share');
    Route::delete('/recipes/{recipe}/share', [ShareController::class, 'destroy'])->name('recipes.unshare');
    Route::post('/recipes/{recipe}/images', [ImageController::class, 'store'])->middleware('throttle:photos')->name('recipes.images.store');

    Route::delete('/images/{image}', [ImageController::class, 'destroy'])->name('images.destroy');
    Route::get('/tags', [TagController::class, 'index'])->name('tags.index');

    Route::get('/admin/users', [AdminUserController::class, 'index'])->can('viewAny', User::class)->name('admin.users.index');
    Route::post('/admin/users/{user}/password', [AdminUserController::class, 'resetPassword'])->can('manage', 'user')->name('admin.users.password');
    Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy'])->can('manage', 'user')->name('admin.users.destroy');
});
