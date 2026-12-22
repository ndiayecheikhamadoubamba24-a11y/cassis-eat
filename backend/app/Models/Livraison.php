<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Livraison extends Model
{
    protected $attributes = ['statut' => 'en_attente'];

    protected $fillable = ['commande_id', 'livreur_id', 'statut'];

    protected $hidden = ['signature_path', 'photo_path'];

    protected $appends = ['a_preuves'];

    protected $casts = ['livree_at' => 'datetime', 'geo_latitude' => 'float', 'geo_longitude' => 'float'];

    public function getAPreuvesAttribute(): bool
    {
        return $this->photo_path !== null && $this->signature_path !== null;
    }

    public function commande(): BelongsTo
    {
        return $this->belongsTo(Commande::class);
    }
}
