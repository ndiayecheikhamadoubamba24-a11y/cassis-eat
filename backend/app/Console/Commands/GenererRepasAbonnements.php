<?php

namespace App\Console\Commands;

use App\Models\Abonnement;
use App\Models\Commande;
use App\Models\Detenu;
use App\Models\Produit;
use App\Support\Audit;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Crée chaque jour la commande du repas pour chaque abonnement « détenu » actif.
 * Les commandes sont déjà payées (par l'abonnement) : il reste à assigner un livreur.
 */
class GenererRepasAbonnements extends Command
{
    protected $signature = 'abonnements:generer-repas {--date= : Date (AAAA-MM-JJ), aujourd\'hui par défaut}';

    protected $description = 'Crée les commandes repas du jour pour les abonnements actifs';

    public function handle(): int
    {
        $jour = $this->option('date') ? \Carbon\Carbon::parse($this->option('date')) : today();
        $crees = 0;

        $abonnements = Abonnement::where('statut', 'actif')->where('type_abonnement', 'detenu')
            ->whereDate('date_debut', '<=', $jour)->whereDate('date_fin', '>=', $jour)->get();

        foreach ($abonnements as $abo) {
            $dejaFaites = Commande::where('abonnement_id', $abo->id)->where('statut', '!=', 'annulee')->count();
            $existeAujourdhui = Commande::where('abonnement_id', $abo->id)->whereDate('created_at', $jour)->exists();
            if ($existeAujourdhui || $dejaFaites >= $abo->nombre_repas_total) {
                continue;
            }
            $detenu = Detenu::find($abo->detenu_id);
            if (! $detenu || $detenu->statut_verification === 'introuvable') {
                continue;
            }
            $repas = Produit::repasPour($detenu->regime_alimentaire, $jour->dayOfYear);
            if (! $repas) {
                $this->warn('Aucun repas actif au catalogue.');
                break;
            }

            DB::transaction(function () use ($abo, $detenu, $repas, &$crees) {
                $commande = new Commande([
                    'utilisateur_id' => $abo->utilisateur_id, 'prison_id' => $detenu->prison_id, 'detenu_id' => $detenu->id,
                    'abonnement_id' => $abo->id, 'montant_total' => $abo->prixRepas(), 'type' => 'standard', 'mode_paiement' => $abo->mode_paiement,
                ]);
                $commande->statut = 'payee';
                $commande->save();
                $commande->lignes()->create(['produit_id' => $repas->id, 'quantite' => 1, 'prix_unitaire' => $abo->prixRepas()]);
                Audit::log('abonnement.repas_genere', $commande, ['abonnement' => $abo->id]);
                $crees++;
            });
        }

        $this->info("{$crees} repas d'abonnement créés pour le {$jour->toDateString()}.");

        return self::SUCCESS;
    }
}
