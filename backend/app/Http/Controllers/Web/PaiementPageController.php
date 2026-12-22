<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Paiement;
use App\Payments\PaymentManager;
use Illuminate\Http\Request;

class PaiementPageController extends Controller
{
    /** Page de paiement de test (mode simulation uniquement, lien signé valable 30 min). */
    public function test(string $reference)
    {
        $paiement = Paiement::where('reference', $reference)->where('prestataire', 'simulation')->firstOrFail();

        return view('paiement.test', ['paiement' => $paiement]);
    }

    public function testValider(Request $request, string $reference)
    {
        $paiement = Paiement::where('reference', $reference)->where('prestataire', 'simulation')->firstOrFail();
        PaymentManager::appliquer($paiement, $request->input('action') === 'payer', 'SIMULATION');

        return redirect(PaymentManager::urlRetour($paiement));
    }

    /** Page de retour après paiement (Wave, PayDunya ou test) : renvoie vers l'application. */
    public function retour(Request $request)
    {
        $paiement = Paiement::where('reference', (string) $request->query('ref'))->firstOrFail();
        $paiement = PaymentManager::synchroniser($paiement);
        $retourApp = config('services.paiement.app_return_url').'?ref='.urlencode($paiement->reference);

        return view('paiement.retour', ['paiement' => $paiement, 'retourApp' => $retourApp]);
    }
}
