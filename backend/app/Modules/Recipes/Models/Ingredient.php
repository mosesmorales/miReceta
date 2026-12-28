<?php

namespace App\Modules\Recipes\Models;

use App\Modules\Recipes\Enums\Unit;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $position
 * @property string|null $group_name
 * @property string $name
 * @property float|null $quantity
 * @property Unit|null $unit
 * @property string|null $note
 */
class Ingredient extends Model
{
    use HasUlids;

    protected $fillable = ['position', 'group_name', 'name', 'quantity', 'unit', 'note'];

    protected function casts(): array
    {
        // The decimal cast would turn quantity into a string in the JSON.
        return ['quantity' => 'float', 'unit' => Unit::class];
    }
}
