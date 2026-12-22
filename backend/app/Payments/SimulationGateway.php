<?php

namespace App\Payments;

use App\Models\Paiement;
use Illuminate\Support\Facades\URL;

/** Page de paiement de test servie par l'API, pour développer sans compte marchand. */
class SimulationGateway implements PaymentGateway
{
    public function creer(Paiement $paiement): array
    {
        $url = URL::temporarySignedRoute('paiement.test', now()->addMinutes(30), ['reference' => $paiement->reference]);

        return [$url, 'SIM-'.$paiement->reference];
    }

    public function statut(Paiement $paiement): string
    {
        return $paiement->statut; // seule la page de test change le statut
    }
}
