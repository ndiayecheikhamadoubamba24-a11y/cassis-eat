<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Abonnement;
use App\Models\CagnotteMouvement;
use App\Models\Commande;
use App\Models\Paiement;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaiementController extends Controller
{
    /** Webhook prestataire, signé en HMAC SHA-256 (en-tête X-Signature). */
    public function webhook(Request $request)
    {
        $secret = config('services.paiement.webhook_secret');
        $signature = hash_hmac('sha256', $request->getContent(), (string) $secret);
        abort_unless($secret && hash_equals($signature, (string) $request->header('X-Signature')), 401, 'Signature invalide.');

        $data = $request->validate(['reference' => 'required|string', 'status' => 'required|string', 'transaction_id' => 'nullable|string']);

        return $this->appliquer(Paiement::where('reference', $data['reference'])->firstOrFail(), $data['status'] === 'success', $data['transaction_id'] ?? null);
    }

    /** Confirmation simulée pour le développement (désactivée par défaut). */
    public function simuler(Request $request, string $reference)
    {
        abort_unless(config('services.paiement.simulation'), 404);
        $paiement = Paiement::where('reference', $reference)->where('utilisateur_id', $request->user()->id)->firstOrFail();

        return $this->appliquer($paiement, $request->boolean('succes', true), 'SIMULATION');
    }

    public function show(Request $request, string $reference)
    {
        return Paiement::where('reference', $reference)->where('utilisateur_id', $request->user()->id)->firstOrFail();
    }

    private function appliquer(Paiement $paiement, bool $succes, ?string $transaction)
    {
        if ($paiement->statut !== 'en_attente') {
            return $paiement; // idempotent
        }

        DB::transaction(function () use ($paiement, $succes, $transaction) {
            $paiement->statut = $succes ? 'reussi' : 'echoue';
            $paiement->transaction_prestataire = $transaction;
            $paiement->save();

            match ($paiement->objet_type) {
                'commande' => $this->commande($paiement, $succes),
                'contribution' => $succes ? CagnotteMouvement::create([
                    'type' => 'contribution', 'montant' => $paiement->montant, 'mode_paiement' => $paiement->mode_paiement,
                    'utilisateur_id' => $paiement->utilisateur_id, 'description' => 'Don à la cagnotte solidaire',
                ]) : null,
                'abonnement' => Abonnement::whereKey($paiement->objet_id)->update(['statut' => $succes ? 'actif' : 'annule']),
                default => null,
            };
        });
        Audit::log('paiement.'.($succes ? 'reussi' : 'echoue'), $paiement, ['objet' => $paiement->objet_type]);

        return $paiement->refresh();
    }

    private function commande(Paiement $paiement, bool $succes): void
    {
        $commande = Commande::find($paiement->objet_id);
        if ($commande && $commande->statut === 'en_attente_paiement') {
            $commande->statut = $succes ? 'payee' : 'annulee';
            $commande->save();
        }
    }
}
