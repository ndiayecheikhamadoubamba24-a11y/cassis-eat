<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Produit extends Model
{
    protected $attributes = ['actif' => true];

    protected $fillable = ['type', 'nom', 'description', 'prix', 'regime_compatible', 'image_url', 'actif'];

    protected $casts = ['regime_compatible' => 'array', 'actif' => 'boolean', 'prix' => 'integer'];
}
