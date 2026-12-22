<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CagnotteMouvement;
use App\Models\Paiement;
use App\Support\Audit;
use Illuminate\Http\Request;

class CagnotteController extends Controller
{
    public const PRIX_REPAS = 2500;

    public function solde()
    {
        $contrib = (int) CagnotteMouvement::where('type', 'contribution')->sum('montant');
        $depenses = (int) CagnotteMouvement::whereIn('type', ['allocation', 'depense'])->sum('montant');
        $solde = $contrib - $depenses;

        return [
            'solde' => $solde, 'total_contributions' => $contrib, 'total_depenses' => $depenses,
            'repas_disponibles' => intdiv(max($solde, 0), self::PRIX_REPAS),
        ];
    }

    /** Historique : complet pour admin/comptable ; anonymisé (sans donateur) pour les autres. */
    public function mouvements(Request $request)
    {
        $user = $request->user('sanctum');
        $complet = $user?->hasRole('admin', 'comptable');

        $rows = CagnotteMouvement::query()
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->string('type')))
            ->when($request->filled('du'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('du')))
            ->when($request->filled('au'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('au')))
            ->latest('id')->limit($complet ? 1000 : 50)->get();

        return $complet ? $rows : $rows->map->only(['id', 'type', 'montant', 'description', 'created_at']);
    }

    public function contribuer(Request $request)
    {
        $data = $request->validate([
            'montant' => 'required|integer|min:500|max:5000000',
            'mode_paiement' => 'required|in:wave,orange_money,free_money,carte',
            'telephone' => 'required_if:mode_paiement,orange_money,free_money|nullable|string|max:30',
        ]);
        $paiement = Paiement::create($data + ['objet_type' => 'contribution', 'utilisateur_id' => $request->user()->id]);

        return response()->json(['reference' => $paiement->reference, 'checkout_url' => $paiement->urlCheckout()], 201);
    }

    /** Dépense hors repas (ex. achat groupé) — admin/comptable uniquement. */
    public function depense(Request $request)
    {
        $data = $request->validate(['montant' => 'required|integer|min:1', 'description' => 'required|string|max:255']);
        abort_if($data['montant'] > CagnotteMouvement::solde(), 422, 'Solde insuffisant.');
        $m = CagnotteMouvement::create($data + ['type' => 'depense', 'utilisateur_id' => $request->user()->id]);
        Audit::log('cagnotte.depense', $m, $data);

        return response()->json($m, 201);
    }
}
