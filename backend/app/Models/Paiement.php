<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Paiement extends Model
{
    protected $attributes = ['statut' => 'en_attente'];

    protected $fillable = ['objet_type', 'objet_id', 'montant', 'mode_paiement', 'telephone', 'utilisateur_id'];

    protected static function booted(): void
    {
        static::creating(fn (Paiement $p) => $p->reference ??= 'PAY-'.strtoupper(Str::random(10)));
    }

    /** URL de paiement selon le prestataire (Wave : lien marchand ; autres : à brancher sur le PSP). */
    public function urlCheckout(): ?string
    {
        return $this->mode_paiement === 'wave'
            ? rtrim(config('services.wave.merchant_url'), '/').'/?amount='.$this->montant
            : null;
    }
}
