<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Abonnement extends Model
{
    public const FORMULES = ['mensuel_30d' => 30, 'quinzaine_15d' => 15, 'hebdo_7d' => 7];

    protected $fillable = ['utilisateur_id', 'detenu_id', 'prison_id', 'type_abonnement', 'formule', 'nombre_repas_total', 'prix_total', 'mode_paiement', 'date_debut', 'date_fin', 'statut'];

    protected $casts = ['date_debut' => 'date', 'date_fin' => 'date'];

    /** Prix unitaire d'un repas de cet abonnement. */
    public function prixRepas(): int
    {
        return intdiv($this->prix_total, max(1, $this->nombre_repas_total));
    }

    public static function prix(int $jours): int
    {
        return $jours * ($jours > 3 ? 2250 : 2500);
    }
}
