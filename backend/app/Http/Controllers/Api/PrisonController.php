<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Prison;
use App\Support\Audit;
use Illuminate\Http\Request;

class PrisonController extends Controller
{
    private function rules(bool $partial = false): array
    {
        $r = $partial ? 'sometimes|' : 'required|';

        return [
            'nom' => $r.'string|max:200', 'ville' => $r.'string|max:100',
            'adresse' => 'nullable|string|max:255', 'telephone' => 'nullable|string|max:30',
            'latitude' => $r.'numeric|between:-90,90', 'longitude' => $r.'numeric|between:-180,180',
            'heure_limite_commande' => $r.'date_format:H:i', 'heure_livraison' => $r.'date_format:H:i',
            'actif' => 'sometimes|boolean',
        ];
    }

    public function index(Request $request)
    {
        return Prison::query()->when(! $request->boolean('tous'), fn ($q) => $q->where('actif', true))->orderBy('id')->get();
    }

    public function show(Prison $prison)
    {
        return $prison;
    }

    public function store(Request $request)
    {
        $prison = Prison::create($request->validate($this->rules()));
        Audit::log('prison.creation', $prison);

        return response()->json($prison, 201);
    }

    public function update(Request $request, Prison $prison)
    {
        $prison->update($request->validate($this->rules(true)));
        Audit::log('prison.modification', $prison);

        return $prison;
    }

    public function destroy(Prison $prison)
    {
        $prison->update(['actif' => false]); // désactivation logique : conserve l'historique des commandes
        Audit::log('prison.desactivation', $prison);

        return response()->noContent();
    }
}
