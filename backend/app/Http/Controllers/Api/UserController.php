<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request)
    {
        return User::with('prison:id,nom')
            ->when($request->filled('role'), fn ($q) => $q->where('role', $request->string('role')))
            ->when($request->filled('q'), fn ($q) => $q->where(fn ($w) => $w->where('nom', 'like', '%'.$request->string('q').'%')->orWhere('email', 'like', '%'.$request->string('q').'%')))
            ->orderBy('nom')->limit(500)->get()
            ->map(fn (User $u) => $u->toArray() + ['a_piece_identite' => (bool) $u->piece_identite_path]);
    }

    /** Création d'un collaborateur : mot de passe généré, retourné une seule fois. */
    public function store(Request $request)
    {
        $data = $request->validate([
            'nom' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'telephone' => 'nullable|string|max:30',
            'role' => ['required', Rule::in(User::ROLES)],
            'prison_id' => 'required_if:role,representant_prison|nullable|exists:prisons,id',
        ]);
        $password = Str::password(14, symbols: false);
        $user = new User(['nom' => $data['nom'], 'email' => $data['email'], 'telephone' => $data['telephone'] ?? null, 'password' => $password]);
        $user->role = $data['role'];
        $user->prison_id = $data['prison_id'] ?? null;
        $user->save();
        Audit::log('utilisateur.creation', $user, ['role' => $user->role]);

        return response()->json(['user' => $user, 'mot_de_passe' => $password], 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'nom' => 'sometimes|string|max:120',
            'role' => ['sometimes', Rule::in(User::ROLES)],
            'prison_id' => 'sometimes|nullable|exists:prisons,id',
            'actif' => 'sometimes|boolean',
        ]);
        abort_if($user->id === $request->user()->id && (($data['actif'] ?? true) === false || ($data['role'] ?? 'admin') !== 'admin'), 422, 'Vous ne pouvez pas retirer vos propres droits.');
        $user->forceFill($data);
        abort_if($user->role === 'representant_prison' && ! $user->prison_id, 422, 'Un représentant doit être rattaché à une prison.');
        $user->save();
        if (($data['actif'] ?? true) === false) {
            $user->tokens()->delete();
        }
        Audit::log('utilisateur.modification', $user, $data);

        return $user;
    }

    public function pieceIdentite(User $user)
    {
        abort_unless($user->piece_identite_path && Storage::disk('local')->exists($user->piece_identite_path), 404);
        Audit::log('utilisateur.consultation_cni', $user);

        return Storage::disk('local')->response($user->piece_identite_path);
    }
}
