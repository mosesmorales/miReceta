<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('images', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->index()->constrained()->cascadeOnDelete();
            $table->foreignUlid('recipe_id')->constrained()->cascadeOnDelete();
            $table->string('key_large');
            $table->string('key_small');
            $table->unsignedSmallInteger('width');
            $table->unsignedSmallInteger('height');
            $table->unsignedInteger('bytes');
            $table->unsignedSmallInteger('position');
            $table->timestamps();
            $table->index(['recipe_id', 'position']);
        });

        // Added here because recipes and images point to each other.
        Schema::table('recipes', function (Blueprint $table) {
            $table->foreign('cover_image_id')->references('id')->on('images')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('recipes', function (Blueprint $table) {
            $table->dropForeign(['cover_image_id']);
        });
        Schema::dropIfExists('images');
    }
};
