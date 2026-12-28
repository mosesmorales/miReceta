<?php

namespace App\Modules\Recipes\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $position
 * @property string $text
 * @property int|null $timer_seconds
 * @property string|null $image_id
 */
class Step extends Model
{
    use HasUlids;

    protected $fillable = ['position', 'text', 'timer_seconds', 'image_id'];
}
