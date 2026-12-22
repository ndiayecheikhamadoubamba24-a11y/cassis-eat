<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Commande;
use App\Models\Detenu;
use App\Models\Livraison;
use App\Models\Paiement;
use App\Models\Prison;
use App\Models\Produit;
use App\Models\User;
use App\Support\Audit;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CommandeController extends Controller
{
    public static function scoped(User $user): Builder
    {
        $q = Commande::query();

        return match ($user->role) {
            'admin', 'comptable' => $q,
            'representant_prison' => $q->where('prison_id', $user->prison_id),
            'livreur' => $q->where('livreur_id', $user->id),
            default => $q->where('utilisateur_id', $user->id),
        };
    }

    private function charger(Commande $c, User $user): array
    {
        $c->loadMissing(['lignes.produit:id,nom,type,image_url', 'prison:id,nom,ville,latitude,longitude', 'detenu', 'livraison', 'livreur:id,nom']);
        $data = $c->toArray();
        $data['detenu'] = $c->detenu?->pourUtilisateur($user);

        return $data;
    }

    public function index(Request $request)
    {
        $user = $request->user();

        return self::scoped($user)
            ->when($request->filled('statut'), fn ($q) => $q->whereIn('statut', explode(',', $request->string('statut'))))
            ->when($request->filled('prison_id'), fn ($q) => $q->where('prison_id', $request->integer('prison_id')))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->string('type')))
            ->latest('id')->limit(300)->get()
            ->map(fn (Commande $c) => $this->charger($c, $user));
    }

    public function show(Request $request, int $id)
    {
        return $this->charger(self::scoped($request->user())->findOrFail($id), $request->user());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'prison_id' => 'required|exists:prisons,id',
            'detenu_id' => 'required_without:detenu|nullable|exists:detenus,id',
            'detenu' => 'required_without:detenu_id|array',
            'detenu.nom' => 'required_with:detenu|string|min:3|max:150',
            'detenu.numero_cellule' => 'nullable|string|max:30',
            'detenu.regime_alimentaire' => 'nullable|in:normal,diabetique,autre',
            'lignes' => 'required|array|min:1|max:30',
            'lignes.*.produit_id' => 'required|integer|exists:produits,id',
            'lignes.*.quantite' => 'required|integer|min:1|max:20',
            'mode_paiement' => 'required|in:wave,orange_money,free_money,carte',
            'telephone_paiement' => 'required_if:mode_paiement,orange_money,free_money|nullable|string|max:30',
        ]);

        $user = $request->user();
        $prison = Prison::findOrFail($data['prison_id']);
        if (! $prison->actif || ! $prison->commandeOuverte()) {
            throw ValidationException::withMessages(['prison_id' => "Les commandes pour cet établissement sont closes (limite {$prison->heure_limite_commande})."]);
        }

        return DB::transaction(function () use ($data, $user, $prison) {
            if (! empty($data['detenu_id'])) {
                $detenu = Detenu::findOrFail($data['detenu_id']);
                if ($detenu->prison_id !== $prison->id) {
                    throw ValidationException::withMessages(['detenu_id' => 'Ce détenu n\'est pas dans cet établissement.']);
                }
            } else {
                $detenu = new Detenu($data['detenu'] + ['prison_id' => $prison->id, 'numero_cellule' => '', 'regime_alimentaire' => 'normal']);
                $detenu->created_by = $user->id;
                $detenu->save();
            }
            if ($detenu->statut_verification === 'introuvable') {
                throw ValidationException::withMessages(['detenu_id' => 'Ce détenu a été signalé introuvable par l\'établissement.']);
            }

            // Prix toujours recalculés côté serveur
            $produits = Produit::whereIn('id', collect($data['lignes'])->pluck('produit_id'))->where('actif', true)->get()->keyBy('id');
            $total = 0;
            $lignes = [];
            foreach ($data['lignes'] as $l) {
                $p = $produits->get($l['produit_id']) ?? throw ValidationException::withMessages(['lignes' => 'Produit indisponible.']);
                $total += $p->prix * $l['quantite'];
                $lignes[] = ['produit_id' => $p->id, 'quantite' => $l['quantite'], 'prix_unitaire' => $p->prix];
            }

            $commande = Commande::create([
                'utilisateur_id' => $user->id, 'prison_id' => $prison->id, 'detenu_id' => $detenu->id,
                'montant_total' => $total, 'type' => 'standard',
                'mode_paiement' => $data['mode_paiement'], 'telephone_paiement' => $data['telephone_paiement'] ?? null,
            ]);
            $commande->lignes()->createMany($lignes);

            $paiement = Paiement::create([
                'objet_type' => 'commande', 'objet_id' => $commande->id, 'montant' => $total,
                'mode_paiement' => $data['mode_paiement'], 'telephone' => $data['telephone_paiement'] ?? null, 'utilisateur_id' => $user->id,
            ]);
            Audit::log('commande.creation', $commande, ['montant' => $total]);

            return response()->json([
                'commande' => $this->charger($commande->refresh(), $user),
                'paiement' => ['reference' => $paiement->reference, 'checkout_url' => $paiement->urlCheckout()],
            ], 201);
        });
    }

    public function annuler(Request $request, int $id)
    {
        $commande = self::scoped($request->user())->findOrFail($id);
        abort_unless($commande->utilisateur_id === $request->user()->id && $commande->statut === 'en_attente_paiement', 422, 'Seule une commande en attente de paiement peut être annulée.');
        $commande->statut = 'annulee';
        $commande->save();
        Audit::log('commande.annulation_client', $commande);

        return $this->charger($commande, $request->user());
    }

    public function updateStatus(Request $request, int $id)
    {
        $user = $request->user();
        $commande = self::scoped($user)->findOrFail($id);
        $data = $request->validate([
            'statut' => 'required|in:payee,en_preparation,en_livraison,livree,annulee',
            'livreur_id' => 'nullable|exists:users,id',
        ]);
        $statut = $data['statut'];

        // Qui peut faire quoi
        $autorise = match ($user->role) {
            'admin' => true,
            'comptable' => in_array($statut, ['en_preparation', 'annulee'], true),
            'livreur' => $statut === 'en_livraison',
            default => false, // la remise finale (livree) passe par /livraisons/{id}/valider
        };
        abort_unless($autorise, 403, 'Transition non autorisée pour votre rôle.');
        if ($statut === 'payee' && ! $user->hasRole('admin')) {
            abort(403);
        }
        if (! $commande->peutPasserA($statut)) {
            throw ValidationException::withMessages(['statut' => "Transition {$commande->statut} → {$statut} impossible."]);
        }

        DB::transaction(function () use ($commande, $statut, $data) {
            if (! empty($data['livreur_id'])) {
                $livreur = User::findOrFail($data['livreur_id']);
                abort_unless($livreur->hasRole('livreur') && $livreur->actif, 422, 'Utilisateur non livreur.');
                $commande->livreur_id = $livreur->id;
            }
            if ($statut === 'en_preparation' && ! $commande->livreur_id) {
                throw ValidationException::withMessages(['livreur_id' => 'Assignez un livreur avant la préparation.']);
            }
            $commande->statut = $statut;
            $commande->save();

            if ($commande->livreur_id && in_array($statut, ['en_preparation', 'en_livraison'], true)) {
                Livraison::updateOrCreate(['commande_id' => $commande->id], [
                    'livreur_id' => $commande->livreur_id,
                    'statut' => $statut === 'en_livraison' ? 'recuperee' : 'en_attente',
                ]);
            }
        });
        Audit::log('commande.statut', $commande, ['statut' => $statut]);

        return $this->charger($commande->refresh(), $user);
    }

    /** Libération manuelle du séquestre (comptable/admin), uniquement après remise validée. */
    public function escrow(Request $request, int $id)
    {
        $commande = Commande::findOrFail($id);
        abort_unless($commande->statut === 'livree', 422, 'Le séquestre ne peut être libéré qu\'après livraison validée.');
        abort_if($commande->escrow_libere, 422, 'Séquestre déjà libéré.');
        $commande->escrow_libere = true;
        $commande->save();
        Audit::log('commande.escrow_libere', $commande);

        return $this->charger($commande, $request->user());
    }
}
