<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Detenu extends Model
{
    protected $table = 'detenus';

    protected $attributes = ['statut_verification' => 'a_verifier', 'regime_alimentaire' => 'normal', 'numero_cellule' => ''];

    protected $fillable = ['prison_id', 'nom', 'numero_cellule', 'regime_alimentaire'];

    protected $casts = ['verifie_le' => 'datetime'];

    public function prison(): BelongsTo
    {
        return $this->belongsTo(Prison::class);
    }

    /** Le régime alimentaire est une donnée de santé : visible seulement par les rôles habilités. */
    public function peutVoirRegime(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return match ($user->role) {
            'admin' => true,
            'representant_prison' => $user->prison_id === $this->prison_id,
            'livreur' => Commande::where('detenu_id', $this->id)->where('livreur_id', $user->id)
                ->whereIn('statut', ['en_preparation', 'en_livraison'])->exists(),
            default => false,
        };
    }

    public function pourUtilisateur(?User $user): array
    {
        $data = $this->toArray();
        if (! $this->peutVoirRegime($user)) {
            $data['regime_alimentaire'] = null;
        }

        return $data;
    }
}
