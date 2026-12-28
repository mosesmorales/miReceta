<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Null until the person answers which theme they want, also in the accounts that exist today.
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('theme_chosen_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('theme_chosen_at');
        });
    }
};
