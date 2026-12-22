<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Paiement extends Model
{
    protected $attributes = ['statut' => 'en_attente'];

    protected $fillable = ['objet_type', 'objet_id', 'montant', 'mode_paiement', 'telephone', 'utilisateur_id'];

    protected $hidden = ['prestataire_ref'];

    protected $casts = ['montant' => 'integer'];

    protected static function booted(): void
    {
        static::creating(fn (Paiement $p) => $p->reference ??= 'PAY-'.strtoupper(Str::random(10)));
    }

    /** Ce que l'application reçoit après création d'un paiement. */
    public function pourClient(): array
    {
        return ['reference' => $this->reference, 'checkout_url' => $this->checkout_url, 'prestataire' => $this->prestataire];
    }
}
