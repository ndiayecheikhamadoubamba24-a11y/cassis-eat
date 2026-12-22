<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Produit;
use App\Support\Audit;
use Illuminate\Http\Request;

class ProduitController extends Controller
{
    private function rules(bool $partial = false): array
    {
        $r = $partial ? 'sometimes|' : 'required|';

        return [
            'type' => $r.'in:repas,boisson,hygiene,vetement,papeterie,divers',
            'nom' => $r.'string|max:150', 'description' => 'nullable|string|max:1000',
            'prix' => $r.'integer|min:0', 'regime_compatible' => $r.'array|min:1',
            'regime_compatible.*' => 'in:normal,diabetique,autre',
            'image_url' => 'nullable|url|max:500', 'actif' => 'sometimes|boolean',
        ];
    }

    public function index(Request $request)
    {
        $admin = $request->user('sanctum')?->hasRole('admin');

        return Produit::query()
            ->when(! ($admin && $request->boolean('tous')), fn ($q) => $q->where('actif', true))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->string('type')))
            ->orderBy('type')->orderBy('nom')->get();
    }

    public function show(Produit $produit)
    {
        return $produit;
    }

    public function store(Request $request)
    {
        $produit = Produit::create($request->validate($this->rules()));
        Audit::log('produit.creation', $produit);

        return response()->json($produit, 201);
    }

    public function update(Request $request, Produit $produit)
    {
        $produit->update($request->validate($this->rules(true)));
        Audit::log('produit.modification', $produit);

        return $produit;
    }

    public function destroy(Produit $produit)
    {
        $produit->update(['actif' => false]);
        Audit::log('produit.desactivation', $produit);

        return response()->noContent();
    }
}
