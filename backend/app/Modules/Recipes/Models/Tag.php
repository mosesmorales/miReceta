<?php

namespace App\Modules\Recipes\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $name
 * @property string $slug
 */
class Tag extends Model
{
    use HasUlids;

    protected $fillable = ['name', 'slug'];
}
