<?php

namespace App\Modules\Images\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $id
 * @property string $user_id
 * @property string $recipe_id
 * @property string $key_large
 * @property string $key_small
 * @property int $width
 * @property int $height
 * @property int $bytes
 * @property int $position
 */
class Image extends Model
{
    use HasUlids;

    protected $fillable = ['key_large', 'key_small', 'width', 'height', 'bytes', 'position'];
}
