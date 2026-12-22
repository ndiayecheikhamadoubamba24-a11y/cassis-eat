<?php

namespace App\Payments;

use App\Models\Paiement;
use Illuminate\Support\Facades\Http;

/**
 * PayDunya Checkout (Orange Money, Free Money, carte bancaire…).
 * Le statut est toujours revérifié auprès de PayDunya (checkout-invoice/confirm) :
 * on ne fait jamais confiance au contenu d'une notification entrante.
 */
class PayDunyaGateway implements PaymentGateway
{
    private function http()
    {
        $c = config('services.paydunya');
        $prefix = $c['mode'] === 'live' ? '/api/v1' : '/sandbox-api/v1';

        return Http::baseUrl('https://app.paydunya.com'.$prefix)
            ->withHeaders([
                'PAYDUNYA-MASTER-KEY' => $c['master_key'],
                'PAYDUNYA-PUBLIC-KEY' => $c['public_key'],
                'PAYDUNYA-PRIVATE-KEY' => $c['private_key'],
                'PAYDUNYA-TOKEN' => $c['token'],
            ])->acceptJson()->asJson()->timeout(20);
    }

    public function creer(Paiement $paiement): array
    {
        $retour = PaymentManager::urlRetour($paiement);
        $channels = array_values(array_filter(array_map('trim', explode(',', (string) config("services.paydunya.channels.{$paiement->mode_paiement}")))));
        $invoice = ['total_amount' => (int) $paiement->montant, 'description' => self::description($paiement)];
        if ($channels) {
            $invoice['channels'] = $channels;
        }

        $res = $this->http()->post('/checkout-invoice/create', [
            'invoice' => $invoice,
            'store' => ['name' => config('services.paydunya.store_name')],
            'custom_data' => ['reference' => $paiement->reference],
            'actions' => [
                'return_url' => $retour,
                'cancel_url' => $retour,
                'callback_url' => PaymentManager::urlPublique('/api/paiements/webhook/paydunya'),
            ],
        ]);
        // Réponse PayDunya : response_code "00" et l'URL de paiement dans response_text
        if (! $res->successful() || (string) $res->json('response_code') !== '00' || ! $res->json('token')) {
            throw new PaymentException('PayDunya : '.($res->json('response_text') ?? 'création du paiement impossible'));
        }

        return [$res->json('response_text'), $res->json('token')];
    }

    public function statut(Paiement $paiement): string
    {
        $res = $this->http()->get('/checkout-invoice/confirm/'.$paiement->prestataire_ref);
        if (! $res->successful()) {
            return 'en_attente';
        }

        return match ($res->json('status')) {
            'completed' => (int) $res->json('invoice.total_amount', $paiement->montant) === (int) $paiement->montant ? 'reussi' : 'echoue',
            'cancelled', 'canceled', 'failed', 'expired' => 'echoue',
            default => 'en_attente',
        };
    }

    private static function description(Paiement $p): string
    {
        return match ($p->objet_type) {
            'commande' => 'Commande repas '.$p->reference,
            'contribution' => 'Don à la cagnotte solidaire',
            'abonnement' => 'Abonnement repas',
            default => 'Paiement Cassis Eats',
        };
    }
}
