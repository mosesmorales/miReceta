<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recipes', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->index()->constrained()->cascadeOnDelete();
            $table->string('title')->default('');
            $table->text('description')->default('');
            $table->string('category')->nullable();
            $table->unsignedSmallInteger('servings')->default(4);
            $table->unsignedSmallInteger('prep_minutes')->nullable();
            $table->unsignedSmallInteger('cook_minutes')->nullable();
            $table->string('difficulty')->nullable();
            $table->string('theme_id')->nullable();
            $table->string('font_id')->nullable();
            $table->ulid('cover_image_id')->nullable();
            $table->boolean('is_favorite')->default(false);
            $table->string('share_token')->nullable()->unique();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recipes');
    }
};
