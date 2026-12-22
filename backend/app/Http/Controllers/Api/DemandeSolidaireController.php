<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CagnotteMouvement;
use App\Models\Commande;
use App\Models\DemandeSolidaire;
use App\Models\Detenu;
use App\Models\Prison;
use App\Models\Produit;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DemandeSolidaireController extends Controller
{
    private static function anonymiser(string $nom): string
    {
        $p = preg_split('/\s+/', trim($nom));

        return count($p) > 1 ? mb_substr($p[0], 0, 1).'. '.mb_substr(end($p), 0, 1).'***' : mb_substr($p[0], 0, 1).'***';
    }

    public function index(Request $request)
    {
        $user = $request->user('sanctum');
        $q = DemandeSolidaire::with('detenu.prison:id,nom,ville')->latest('id');

        if ($user?->hasRole('admin', 'comptable')) {
            return $q->when($request->filled('statut'), fn ($x) => $x->where('statut', $request->string('statut')))->get();
        }
        if ($user?->hasRole('representant_prison')) {
            return $q->whereHas('detenu', fn ($x) => $x->where('prison_id', $user->prison_id))->get();
        }

        // Liste publique anonymisée
        return $q->limit(50)->get()->map(fn (DemandeSolidaire $d) => [
            'id' => $d->id, 'statut' => $d->statut, 'created_at' => $d->created_at,
            'beneficiaire' => self::anonymiser($d->detenu->nom), 'prison' => $d->detenu->prison?->nom,
            'mienne' => $user && $d->signale_par === $user->id,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'prison_id' => 'required|exists:prisons,id',
            'detenu_id' => 'nullable|exists:detenus,id',
            'nom' => 'required_without:detenu_id|nullable|string|min:3|max:150',
            'numero_cellule' => 'nullable|string|max:30',
            'origine' => 'sometimes|in:demande,signalement',
            'motif' => 'required|string|min:10|max:1000',
        ]);
        $user = $request->user();

        $dejaAujourdhui = DemandeSolidaire::where('signale_par', $user->id)->where('created_at', '>=', now()->subDay())->exists();
        abort_if($dejaAujourdhui, 429, 'Une seule demande par 24 heures.');

        $demande = DB::transaction(function () use ($data, $user) {
            if (! empty($data['detenu_id'])) {
                $detenu = Detenu::findOrFail($data['detenu_id']);
                abort_unless($detenu->prison_id === (int) $data['prison_id'], 422, 'Détenu hors de cet établissement.');
            } else {
                $detenu = new Detenu(['prison_id' => $data['prison_id'], 'nom' => $data['nom'], 'numero_cellule' => $data['numero_cellule'] ?? '']);
                $detenu->created_by = $user->id;
                $detenu->save();
            }

            return DemandeSolidaire::create([
                'detenu_id' => $detenu->id, 'signale_par' => $user->id,
                'origine' => $data['origine'] ?? 'demande', 'motif' => $data['motif'],
            ]);
        });

        return response()->json(['id' => $demande->id, 'statut' => $demande->statut], 201);
    }

    /** Finance un repas solidaire depuis la cagnotte : crée une commande solidaire payée + une allocation. */
    public function finance(Request $request, DemandeSolidaire $demande)
    {
        abort_unless($demande->statut === 'en_attente', 422, 'Demande déjà traitée.');

        return DB::transaction(function () use ($demande, $request) {
            $solde = CagnotteMouvement::query()->lockForUpdate()->get(['type', 'montant'])
                ->sum(fn ($m) => $m->type === 'contribution' ? $m->montant : -$m->montant);
            abort_if($solde < CagnotteController::PRIX_REPAS, 422, 'Solde de la cagnotte insuffisant.');

            $detenu = $demande->detenu;
            abort_if($detenu->statut_verification === 'introuvable', 422, 'Détenu introuvable.');
            $prison = Prison::findOrFail($detenu->prison_id);
            $repas = Produit::repasPour($detenu->regime_alimentaire, now()->dayOfYear);
            abort_unless($repas, 422, 'Aucun repas compatible avec le régime du détenu au catalogue.');

            $commande = new Commande([
                'utilisateur_id' => $request->user()->id, 'prison_id' => $prison->id, 'detenu_id' => $detenu->id,
                'montant_total' => CagnotteController::PRIX_REPAS, 'type' => 'solidaire', 'mode_paiement' => 'cagnotte',
            ]);
            $commande->statut = 'payee';
            $commande->save();
            $commande->lignes()->create(['produit_id' => $repas->id, 'quantite' => 1, 'prix_unitaire' => CagnotteController::PRIX_REPAS]);

            CagnotteMouvement::create([
                'type' => 'allocation', 'montant' => CagnotteController::PRIX_REPAS, 'commande_id' => $commande->id,
                'demande_solidaire_id' => $demande->id, 'utilisateur_id' => $request->user()->id,
                'description' => 'Repas solidaire '.$commande->reference,
            ]);

            $demande->statut = 'financee';
            $demande->commande_id = $commande->id;
            $demande->save();
            Audit::log('demande_solidaire.financee', $demande, ['commande' => $commande->reference]);

            return $demande->load('detenu');
        });
    }

    public function reject(Request $request, DemandeSolidaire $demande)
    {
        abort_unless($demande->statut === 'en_attente', 422, 'Demande déjà traitée.');
        $demande->statut = 'rejetee';
        $demande->save();
        Audit::log('demande_solidaire.rejetee', $demande, ['raison' => $request->input('raison')]);

        return $demande;
    }
}
