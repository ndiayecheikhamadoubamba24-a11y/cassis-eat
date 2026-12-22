<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Abonnement;
use App\Models\Livraison;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class LivraisonController extends Controller
{
    private function scoped(Request $request)
    {
        $user = $request->user();
        $q = Livraison::query()->with(['commande.prison:id,nom,ville,latitude,longitude', 'commande.lignes.produit:id,nom', 'commande.detenu']);

        return match ($user->role) {
            'livreur' => $q->where('livreur_id', $user->id),
            'representant_prison' => $q->whereHas('commande', fn ($c) => $c->where('prison_id', $user->prison_id)),
            default => $q,
        };
    }

    public function index(Request $request)
    {
        $user = $request->user();

        return $this->scoped($request)
            ->when($request->filled('statut'), fn ($q) => $q->whereIn('statut', explode(',', $request->string('statut'))))
            ->latest('id')->limit(300)->get()
            ->map(function (Livraison $l) use ($user) {
                $data = $l->toArray();
                $data['commande']['detenu'] = $l->commande->detenu?->pourUtilisateur($user);

                return $data;
            });
    }

    private static function stockerImage(string $base64, string $dossier): string
    {
        $raw = base64_decode(preg_replace('#^data:image/\w+;base64,#', '', $base64), true);
        abort_if($raw === false || strlen($raw) > 6 * 1024 * 1024, 422, 'Image invalide.');
        $info = @getimagesizefromstring($raw);
        abort_unless($info && in_array($info['mime'], ['image/jpeg', 'image/png'], true), 422, 'Format d\'image non accepté.');
        $path = "livraisons_preuves/{$dossier}/".Str::uuid().($info['mime'] === 'image/png' ? '.png' : '.jpg');
        Storage::disk('local')->put($path, $raw);

        return $path;
    }

    /** Le livreur dépose ses preuves (photo + signature + GPS). La remise reste à valider par la prison. */
    public function complete(Request $request, Livraison $livraison)
    {
        abort_unless($livraison->livreur_id === $request->user()->id, 403);
        abort_unless($livraison->commande->statut === 'en_livraison', 422, 'La commande doit être en livraison.');
        $data = $request->validate([
            'photo_base64' => 'required|string',
            'signature_base64' => 'required|string',
            'geo_latitude' => 'nullable|numeric|between:-90,90',
            'geo_longitude' => 'nullable|numeric|between:-180,180',
        ]);
        $livraison->photo_path = self::stockerImage($data['photo_base64'], (string) $livraison->id);
        $livraison->signature_path = self::stockerImage($data['signature_base64'], (string) $livraison->id);
        $livraison->geo_latitude = $data['geo_latitude'] ?? null;
        $livraison->geo_longitude = $data['geo_longitude'] ?? null;
        $livraison->statut = 'a_valider';
        $livraison->save();
        Audit::log('livraison.preuves_deposees', $livraison);

        return $livraison;
    }

    /** Téléchargement d'une preuve (photo ou signature) pour les rôles habilités. */
    public function preuve(Request $request, int $id, string $type)
    {
        $livraison = $this->scoped($request)->findOrFail($id);
        $path = $type === 'photo' ? $livraison->photo_path : ($type === 'signature' ? $livraison->signature_path : null);
        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }

    /** Le représentant de la prison confirme la remise en cellule → commande livrée, séquestre libéré. */
    public function valider(Request $request, int $id)
    {
        $livraison = $this->scoped($request)->findOrFail($id);
        abort_unless($livraison->statut === 'a_valider', 422, 'Aucune preuve de dépôt à valider.');
        $data = $request->validate([
            'accepte' => 'required|boolean',
            'note_qualite' => 'required_if:accepte,true|nullable|integer|min:1|max:5',
            'commentaire_qualite' => 'nullable|string|max:1000',
        ]);

        DB::transaction(function () use ($livraison, $data, $request) {
            $livraison->valide_par = $request->user()->id;
            $livraison->note_qualite = $data['note_qualite'] ?? null;
            $livraison->commentaire_qualite = $data['commentaire_qualite'] ?? null;
            $commande = $livraison->commande;

            if ($data['accepte']) {
                $livraison->statut = 'livree';
                $livraison->livree_at = now();
                $commande->statut = 'livree';
                $commande->escrow_libere = true;
                $commande->save();
                if ($commande->abonnement_id) {
                    $abo = Abonnement::find($commande->abonnement_id);
                    $abo->increment('repas_livres_count');
                    if ($abo->repas_livres_count >= $abo->nombre_repas_total) {
                        $abo->update(['statut' => 'termine']);
                    }
                }
            } else {
                $livraison->statut = 'echec';
            }
            $livraison->save();
        });
        Audit::log('livraison.'.($data['accepte'] ? 'validee' : 'refusee'), $livraison, ['note' => $data['note_qualite'] ?? null]);

        return $livraison->refresh();
    }
}
