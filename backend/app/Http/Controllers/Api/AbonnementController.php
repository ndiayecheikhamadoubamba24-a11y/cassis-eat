<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Abonnement;
use App\Models\Detenu;
use App\Models\Paiement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AbonnementController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        return Abonnement::query()
            ->when(! $user->hasRole('admin', 'comptable'), fn ($q) => $q->where('utilisateur_id', $user->id))
            ->latest('id')->get();
    }

    public function show(Request $request, Abonnement $abonnement)
    {
        $user = $request->user();
        abort_unless($user->hasRole('admin', 'comptable') || $abonnement->utilisateur_id === $user->id, 404);

        return $abonnement;
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'type_abonnement' => 'required|in:detenu,cagnotte_solidaire',
            'formule' => 'required|in:mensuel_30d,quinzaine_15d,hebdo_7d,custom',
            'jours' => 'required_if:formule,custom|nullable|integer|min:1|max:90',
            'detenu_id' => 'required_if:type_abonnement,detenu|nullable|exists:detenus,id',
            'mode_paiement' => 'required|in:wave,orange_money',
            'telephone' => 'required_if:mode_paiement,orange_money|nullable|string|max:30',
        ]);
        $jours = $data['formule'] === 'custom' ? (int) $data['jours'] : Abonnement::FORMULES[$data['formule']];
        $prix = Abonnement::prix($jours);
        $detenu = ! empty($data['detenu_id']) ? Detenu::find($data['detenu_id']) : null;

        return DB::transaction(function () use ($data, $jours, $prix, $detenu, $request) {
            $abo = new Abonnement([
                'utilisateur_id' => $request->user()->id, 'detenu_id' => $detenu?->id, 'prison_id' => $detenu?->prison_id,
                'type_abonnement' => $data['type_abonnement'], 'formule' => $data['formule'],
                'nombre_repas_total' => $jours, 'prix_total' => $prix, 'mode_paiement' => $data['mode_paiement'],
                'date_debut' => now()->toDateString(), 'date_fin' => now()->addDays($jours - 1)->toDateString(),
            ]);
            $abo->statut = 'en_attente_paiement';
            $abo->save();

            $paiement = Paiement::create([
                'objet_type' => 'abonnement', 'objet_id' => $abo->id, 'montant' => $prix,
                'mode_paiement' => $data['mode_paiement'], 'telephone' => $data['telephone'] ?? null, 'utilisateur_id' => $request->user()->id,
            ]);

            return response()->json(['abonnement' => $abo, 'paiement' => ['reference' => $paiement->reference, 'checkout_url' => $paiement->urlCheckout()]], 201);
        });
    }
}
