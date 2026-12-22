<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use LogicException;

/** Grand livre append-only : aucune modification ni suppression possible. */
class CagnotteMouvement extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['type', 'montant', 'description', 'mode_paiement', 'commande_id', 'demande_solidaire_id', 'utilisateur_id'];

    protected $casts = ['montant' => 'integer'];

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Le grand livre de la cagnotte est en écriture seule.'));
        static::deleting(fn () => throw new LogicException('Le grand livre de la cagnotte est en écriture seule.'));
    }

    public static function solde(): int
    {
        $entrees = (int) static::where('type', 'contribution')->sum('montant');
        $sorties = (int) static::whereIn('type', ['allocation', 'depense'])->sum('montant');

        return $entrees - $sorties;
    }
}
