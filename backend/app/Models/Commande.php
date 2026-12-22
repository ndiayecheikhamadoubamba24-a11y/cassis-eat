<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Commande extends Model
{
    public const TRANSITIONS = [
        'en_attente_paiement' => ['payee', 'annulee'],
        'payee' => ['en_preparation', 'annulee'],
        'en_preparation' => ['en_livraison'],
        'en_livraison' => ['livree'],
        'livree' => [],
        'annulee' => [],
    ];

    protected $attributes = ['statut' => 'en_attente_paiement', 'escrow_libere' => false, 'type' => 'standard'];

    protected $fillable = ['utilisateur_id', 'prison_id', 'detenu_id', 'abonnement_id', 'montant_total', 'type', 'mode_paiement', 'telephone_paiement'];

    protected $casts = ['escrow_libere' => 'boolean', 'montant_total' => 'integer'];

    protected static function booted(): void
    {
        static::creating(fn (Commande $c) => $c->reference ??= 'CMD-'.strtoupper(Str::random(8)));
    }

    public function peutPasserA(string $statut): bool
    {
        return in_array($statut, self::TRANSITIONS[$this->statut] ?? [], true);
    }

    public function lignes(): HasMany
    {
        return $this->hasMany(CommandeLigne::class);
    }

    public function prison(): BelongsTo
    {
        return $this->belongsTo(Prison::class);
    }

    public function detenu(): BelongsTo
    {
        return $this->belongsTo(Detenu::class);
    }

    public function livreur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'livreur_id');
    }

    public function livraison(): HasOne
    {
        return $this->hasOne(Livraison::class);
    }
}
