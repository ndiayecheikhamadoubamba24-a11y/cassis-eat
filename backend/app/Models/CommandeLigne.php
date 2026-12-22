<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommandeLigne extends Model
{
    public $timestamps = false;

    protected $fillable = ['produit_id', 'quantite', 'prix_unitaire'];

    public function produit(): BelongsTo
    {
        return $this->belongsTo(Produit::class);
    }
}
