<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Prison extends Model
{
    protected $attributes = ['actif' => true];

    protected $fillable = ['nom', 'ville', 'adresse', 'telephone', 'latitude', 'longitude', 'heure_limite_commande', 'heure_livraison', 'actif'];

    protected $casts = ['latitude' => 'float', 'longitude' => 'float', 'actif' => 'boolean'];

    public function commandeOuverte(?\DateTimeInterface $now = null): bool
    {
        $now ??= now('Africa/Dakar');

        return $now->format('H:i') < $this->heure_limite_commande;
    }
}
