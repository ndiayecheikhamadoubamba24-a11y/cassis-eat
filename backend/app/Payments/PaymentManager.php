<?php

namespace App\Payments;

use App\Models\Abonnement;
use App\Models\CagnotteMouvement;
use App\Models\Commande;
use App\Models\Paiement;
use App\Support\Audit;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class PaymentManager
{
    /** Choisit le prestataire selon le moyen de paiement et la configuration. */
    public static function prestatairePour(string $mode): string
    {
        if (config('services.paiement.mode') === 'simulation') {
            return 'simulation';
        }
        if ($mode === 'wave' && config('services.wave.api_key')) {
            return 'wave';
        }
        if (in_array($mode, ['orange_money', 'free_money', 'carte'], true) && config('services.paydunya.master_key')) {
            return 'paydunya';
        }
        if (app()->environment('production')) {
            throw new PaymentException("Le paiement {$mode} n'est pas encore configuré.");
        }

        return 'simulation';
    }

    public static function gateway(string $prestataire): PaymentGateway
    {
        return match ($prestataire) {
            'wave' => app(WaveGateway::class),
            'paydunya' => app(PayDunyaGateway::class),
            default => app(SimulationGateway::class),
        };
    }

    /** Crée la session de paiement et enregistre l'URL de checkout. */
    public static function demarrer(Paiement $paiement): Paiement
    {
        $paiement->prestataire = self::prestatairePour($paiement->mode_paiement);
        $paiement->save(); // la référence doit exister avant l'appel au prestataire
        [$url, $ref] = self::gateway($paiement->prestataire)->creer($paiement);
        $paiement->checkout_url = $url;
        $paiement->prestataire_ref = $ref;
        $paiement->save();

        return $paiement;
    }

    public static function urlPublique(string $chemin): string
    {
        return rtrim((string) config('services.paiement.public_url'), '/').$chemin;
    }

    public static function urlRetour(Paiement $p): string
    {
        return self::urlPublique('/paiement/retour?ref='.urlencode($p->reference));
    }

    /** Interroge le prestataire et applique le résultat (utile sans webhook, ex. en local). */
    public static function synchroniser(Paiement $paiement): Paiement
    {
        if ($paiement->statut !== 'en_attente' || ! $paiement->prestataire_ref || $paiement->prestataire === 'simulation') {
            return $paiement;
        }
        try {
            $statut = self::gateway($paiement->prestataire)->statut($paiement);
        } catch (Throwable $e) {
            Log::warning('Vérification paiement impossible', ['ref' => $paiement->reference, 'erreur' => $e->getMessage()]);

            return $paiement;
        }

        return $statut === 'en_attente' ? $paiement : self::appliquer($paiement, $statut === 'reussi');
    }

    /** Applique un résultat de paiement à son objet. Idempotent. */
    public static function appliquer(Paiement $paiement, bool $succes, ?string $transaction = null): Paiement
    {
        $applique = DB::transaction(function () use ($paiement, $succes, $transaction) {
            $p = Paiement::whereKey($paiement->id)->lockForUpdate()->first();
            if ($p->statut !== 'en_attente') {
                return false;
            }
            $p->statut = $succes ? 'reussi' : 'echoue';
            $p->transaction_prestataire = $transaction ?? $p->transaction_prestataire;
            $p->save();

            match ($p->objet_type) {
                'commande' => self::commande($p, $succes),
                'contribution' => $succes ? CagnotteMouvement::create([
                    'type' => 'contribution', 'montant' => $p->montant, 'mode_paiement' => $p->mode_paiement,
                    'utilisateur_id' => $p->utilisateur_id, 'description' => 'Don à la cagnotte solidaire',
                ]) : null,
                'abonnement' => self::abonnement($p, $succes),
                default => null,
            };

            return true;
        });
        if ($applique) {
            Audit::log('paiement.'.($succes ? 'reussi' : 'echoue'), $paiement, ['objet' => $paiement->objet_type, 'prestataire' => $paiement->prestataire]);
        }

        return $paiement->refresh();
    }

    private static function commande(Paiement $p, bool $succes): void
    {
        $commande = Commande::find($p->objet_id);
        if ($commande && $commande->statut === 'en_attente_paiement') {
            $commande->statut = $succes ? 'payee' : 'annulee';
            $commande->save();
        }
    }

    private static function abonnement(Paiement $p, bool $succes): void
    {
        $abo = Abonnement::find($p->objet_id);
        if (! $abo || $abo->statut !== 'en_attente_paiement') {
            return;
        }
        $abo->statut = $succes ? 'actif' : 'annule';
        $abo->save();
        // Parrainage : le montant alimente directement la cagnotte solidaire
        if ($succes && $abo->type_abonnement === 'cagnotte_solidaire') {
            CagnotteMouvement::create([
                'type' => 'contribution', 'montant' => $abo->prix_total, 'mode_paiement' => $p->mode_paiement,
                'utilisateur_id' => $p->utilisateur_id, 'description' => "Parrainage {$abo->nombre_repas_total} repas",
            ]);
        }
    }
}
