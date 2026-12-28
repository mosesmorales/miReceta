<?php

namespace App\Modules\Recipes\Enums;

enum Category: string
{
    case Desayuno = 'desayuno';
    case Comida = 'comida';
    case Cena = 'cena';
    case Postre = 'postre';
    case Pan = 'pan';
    case Bebida = 'bebida';
    case Salsa = 'salsa';
    case Botana = 'botana';
}
