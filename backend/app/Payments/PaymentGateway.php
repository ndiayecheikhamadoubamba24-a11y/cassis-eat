<?php

namespace App\Payments;

use App\Models\Paiement;

interface PaymentGateway
{
    /** Crée la session chez le prestataire. Renvoie [checkout_url, référence prestataire]. */
    public function creer(Paiement $paiement): array;

    /** Interroge le prestataire : 'reussi', 'echoue' ou 'en_attente'. */
    public function statut(Paiement $paiement): string;
}
