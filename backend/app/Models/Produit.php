<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Produit extends Model
{
    protected $attributes = ['actif' => true];

    protected $fillable = ['type', 'nom', 'description', 'prix', 'regime_compatible', 'image_url', 'actif'];

    protected $casts = ['regime_compatible' => 'array', 'actif' => 'boolean', 'prix' => 'integer'];

    /** Repas actif compatible avec un régime, qui tourne selon la graine (ex. jour de l'année). */
    public static function repasPour(string $regime, int $graine = 0): ?self
    {
        $repas = static::where('type', 'repas')->where('actif', true)->orderBy('id')->get()
            ->filter(fn (self $p) => in_array($regime, $p->regime_compatible ?? [], true))->values();

        return $repas->isEmpty() ? null : $repas[$graine % $repas->count()];
    }
}
