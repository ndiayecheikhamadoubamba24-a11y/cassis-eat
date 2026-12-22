<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Paiement;
use App\Payments\PaymentManager;
use App\Payments\WaveGateway;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaiementController extends Controller
{
    /** Statut d'un paiement ; s'il est en attente, on interroge le prestataire. */
    public function show(Request $request, string $reference)
    {
        $paiement = Paiement::where('reference', $reference)->where('utilisateur_id', $request->user()->id)->firstOrFail();
        $paiement = PaymentManager::synchroniser($paiement);

        return $paiement->only(['reference', 'statut', 'montant', 'mode_paiement', 'objet_type', 'objet_id', 'prestataire']);
    }

    /** Webhook Wave — signature « Wave-Signature » (ou secret partagé « Authorization: Bearer »). */
    public function webhookWave(Request $request)
    {
        $secret = (string) config('services.wave.webhook_secret');
        $corps = $request->getContent();
        $valide = $secret !== '' && (
            WaveGateway::signatureValide((string) $request->header('Wave-Signature'), $corps, $secret)
            || hash_equals('Bearer '.$secret, (string) $request->header('Authorization'))
        );
        abort_unless($valide, 401, 'Signature invalide.');

        $evt = json_decode($corps, true) ?: [];
        $session = $evt['data'] ?? [];
        $paiement = isset($session['client_reference'])
            ? Paiement::where('reference', $session['client_reference'])->where('prestataire', 'wave')->first()
            : null;
        if (! $paiement) {
            return response()->json(['ok' => true]); // évènement sans rapport (2xx pour éviter les renvois)
        }

        match ($evt['type'] ?? null) {
            'checkout.session.completed' => PaymentManager::appliquer($paiement, WaveGateway::interpreter($session, $paiement) === 'reussi', $session['transaction_id'] ?? null),
            'checkout.session.payment_failed' => PaymentManager::appliquer($paiement, false),
            default => null,
        };

        return response()->json(['ok' => true]);
    }

    /** Notification PayDunya : on ne lit que le token, puis on revérifie le statut auprès de PayDunya. */
    public function webhookPaydunya(Request $request)
    {
        $data = $request->input('data');
        if (is_string($data)) {
            $data = json_decode($data, true);
        }
        $token = $data['invoice']['token'] ?? $request->input('token');
        $paiement = $token ? Paiement::where('prestataire', 'paydunya')->where('prestataire_ref', $token)->first() : null;
        if ($paiement) {
            PaymentManager::synchroniser($paiement);
        } else {
            Log::info('Notification PayDunya sans paiement correspondant');
        }

        return response()->json(['ok' => true]);
    }
}
