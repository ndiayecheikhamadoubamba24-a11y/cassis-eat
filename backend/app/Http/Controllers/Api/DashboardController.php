<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Commande;
use App\Models\DemandeSolidaire;
use App\Models\Prison;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function kpis()
    {
        $depuis = now()->subDays(29)->startOfDay();
        $serie = Commande::where('created_at', '>=', $depuis)->where('statut', '!=', 'annulee')
            ->selectRaw('date(created_at) as jour, count(*) as commandes, sum(montant_total) as montant')
            ->groupBy('jour')->orderBy('jour')->get()->keyBy('jour');

        $jours = collect(range(0, 29))->map(function ($i) use ($depuis, $serie) {
            $j = $depuis->copy()->addDays($i)->toDateString();

            return ['jour' => $j, 'commandes' => (int) ($serie[$j]->commandes ?? 0), 'montant' => (int) ($serie[$j]->montant ?? 0)];
        });

        $parPrison = Commande::where('statut', '!=', 'annulee')
            ->join('prisons', 'prisons.id', '=', 'commandes.prison_id')
            ->select('prisons.nom', DB::raw('count(*) as total'))->groupBy('prisons.nom')->get();

        return [
            'commandes_jour' => Commande::whereDate('created_at', today())->where('statut', '!=', 'annulee')->count(),
            'repas_livres' => Commande::where('statut', 'livree')->count(),
            'escrow_en_attente' => (int) Commande::whereIn('statut', ['payee', 'en_preparation', 'en_livraison', 'livree'])->where('escrow_libere', false)->sum('montant_total'),
            'cagnotte' => app(CagnotteController::class)->solde(),
            'beneficiaires_servis' => DemandeSolidaire::where('statut', 'financee')->distinct('detenu_id')->count('detenu_id'),
            'demandes_en_attente' => DemandeSolidaire::where('statut', 'en_attente')->count(),
            'prisons_actives' => Prison::where('actif', true)->count(),
            'serie_30j' => $jours,
            'par_prison' => $parPrison,
        ];
    }
}
