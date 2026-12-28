<?php

namespace App\Modules\Recipes\Enums;

enum Unit: string
{
    case Gram = 'g';
    case Kilogram = 'kg';
    case Milliliter = 'ml';
    case Liter = 'l';
    case Cup = 'taza';
    case Tablespoon = 'cucharada';
    case Teaspoon = 'cucharadita';
    case Piece = 'pieza';
    case Pinch = 'pizca';
    case ToTaste = 'al gusto';
}
