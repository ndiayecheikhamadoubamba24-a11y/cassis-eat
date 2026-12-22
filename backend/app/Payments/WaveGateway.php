<?php

namespace App\Payments;

use App\Models\Paiement;
use Illuminate\Support\Facades\Http;

/** Wave Checkout API — https://docs.wave.com/checkout */
class WaveGateway implements PaymentGateway
{
    private function http()
    {
        return Http::baseUrl(config('services.wave.base_url'))
            ->withToken(config('services.wave.api_key'))
            ->acceptJson()->timeout(20);
    }

    public function creer(Paiement $paiement): array
    {
        $retour = PaymentManager::urlRetour($paiement);
        $res = $this->http()->post('/v1/checkout/sessions', [
            'amount' => (string) $paiement->montant, // XOF : entier, sans décimales
            'currency' => 'XOF',
            'client_reference' => $paiement->reference,
            'success_url' => $retour,
            'error_url' => $retour,
        ]);
        if (! $res->successful() || ! $res->json('wave_launch_url')) {
            throw new PaymentException('Wave : '.($res->json('message') ?? $res->json('code') ?? 'création du paiement impossible'));
        }

        return [$res->json('wave_launch_url'), $res->json('id')];
    }

    public function statut(Paiement $paiement): string
    {
        $res = $this->http()->get('/v1/checkout/sessions/'.$paiement->prestataire_ref);
        if (! $res->successful()) {
            return 'en_attente';
        }

        return self::interpreter($res->json(), $paiement);
    }

    /** Traduit un objet « Checkout Session » Wave en statut interne. */
    public static function interpreter(array $session, Paiement $paiement): string
    {
        if (($session['payment_status'] ?? null) === 'succeeded') {
            // Garde-fou : le montant encaissé doit correspondre exactement
            return (int) ($session['amount'] ?? 0) === (int) $paiement->montant
                && ($session['currency'] ?? 'XOF') === 'XOF' ? 'reussi' : 'echoue';
        }
        if (($session['checkout_status'] ?? null) === 'expired' || ($session['payment_status'] ?? null) === 'cancelled') {
            return 'echoue';
        }

        return 'en_attente';
    }

    /** Vérifie l'en-tête « Wave-Signature: t=...,v1=... » (HMAC-SHA256 de t + corps brut). */
    public static function signatureValide(string $entete, string $corps, string $secret, int $toleranceSec = 300): bool
    {
        $t = null;
        $signatures = [];
        foreach (explode(',', $entete) as $partie) {
            [$k, $v] = array_pad(explode('=', trim($partie), 2), 2, '');
            if ($k === 't') {
                $t = $v;
            } elseif ($k === 'v1') {
                $signatures[] = $v;
            }
        }
        if (! $t || ! ctype_digit($t) || abs(time() - (int) $t) > $toleranceSec || ! $signatures) {
            return false;
        }
        $attendu = hash_hmac('sha256', $t.$corps, $secret);
        foreach ($signatures as $sig) {
            if (hash_equals($attendu, $sig)) {
                return true;
            }
        }

        return false;
    }
}
