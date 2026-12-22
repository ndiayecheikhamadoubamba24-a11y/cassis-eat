<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Detenu;
use App\Support\Audit;
use Illuminate\Http\Request;

class DetenuController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $q = Detenu::query()->with('prison:id,nom,ville');

        if ($user->hasRole('representant_prison')) {
            $q->where('prison_id', $user->prison_id);
        } elseif ($user->hasRole('utilisateur', 'livreur')) {
            // Recherche ciblée uniquement (pas d'export de la liste des détenus)
            $request->validate(['prison_id' => 'required|integer', 'q' => 'required|string|min:2']);
        }

        $q->when($request->filled('prison_id'), fn ($x) => $x->where('prison_id', $request->integer('prison_id')))
            ->when($request->filled('q'), fn ($x) => $x->where(fn ($w) => $w
                ->where('nom', 'like', '%'.$request->string('q').'%')
                ->orWhere('numero_cellule', 'like', '%'.$request->string('q').'%')))
            ->when($request->filled('statut_verification'), fn ($x) => $x->where('statut_verification', $request->string('statut_verification')));

        $limit = $user->hasRole('utilisateur', 'livreur') ? 10 : 200;

        return $q->orderBy('nom')->limit($limit)->get()->map(fn (Detenu $d) => $d->pourUtilisateur($user));
    }

    public function show(Request $request, Detenu $detenu)
    {
        $user = $request->user();
        abort_if($user->hasRole('representant_prison') && $user->prison_id !== $detenu->prison_id, 403);

        return $detenu->load('prison:id,nom,ville')->pourUtilisateur($user);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'prison_id' => 'required|exists:prisons,id',
            'nom' => 'required|string|min:3|max:150',
            'numero_cellule' => 'nullable|string|max:30',
            'regime_alimentaire' => 'nullable|in:normal,diabetique,autre',
        ]);
        $user = $request->user();
        abort_if($user->hasRole('representant_prison') && $user->prison_id !== (int) $data['prison_id'], 403);

        $detenu = new Detenu($data + ['numero_cellule' => '', 'regime_alimentaire' => 'normal']);
        $detenu->created_by = $user->id;
        $detenu->save(); // statut 'a_verifier' par défaut
        Audit::log('detenu.creation', $detenu);

        return response()->json($detenu->fresh()->pourUtilisateur($user), 201);
    }

    public function update(Request $request, Detenu $detenu)
    {
        $detenu->update($request->validate([
            'nom' => 'sometimes|string|min:3|max:150',
            'numero_cellule' => 'sometimes|string|max:30',
            'regime_alimentaire' => 'sometimes|in:normal,diabetique,autre',
            'prison_id' => 'sometimes|exists:prisons,id',
        ]));
        Audit::log('detenu.modification', $detenu);

        return $detenu->pourUtilisateur($request->user());
    }

    public function verify(Request $request, Detenu $detenu)
    {
        $user = $request->user();
        abort_if($user->hasRole('representant_prison') && $user->prison_id !== $detenu->prison_id, 403, 'Détenu hors de votre établissement.');
        $data = $request->validate([
            'statut_verification' => 'required|in:verifie,introuvable',
            'numero_cellule' => 'sometimes|string|max:30',
            'regime_alimentaire' => 'sometimes|in:normal,diabetique,autre',
        ]);
        $detenu->fill(collect($data)->except('statut_verification')->all());
        $detenu->statut_verification = $data['statut_verification'];
        $detenu->verifie_par = $user->id;
        $detenu->verifie_le = now();
        $detenu->save();
        Audit::log('detenu.verification', $detenu, ['statut' => $data['statut_verification']]);

        return $detenu->pourUtilisateur($user);
    }

    public function destroy(Detenu $detenu)
    {
        // Rétention CDP/RGPD : anonymisation plutôt que suppression (cohérence comptable)
        $detenu->forceFill(['nom' => 'DÉTENU_LIBÉRÉ_ANONYME', 'numero_cellule' => 'EX-CELLULE'])->save();
        Audit::log('detenu.anonymisation', $detenu);

        return response()->noContent();
    }
}
