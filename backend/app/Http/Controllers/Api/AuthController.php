<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'nom' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'telephone' => 'nullable|string|max:30',
            'password' => 'required|string|min:8',
        ]);
        $user = User::create($data); // rôle 'utilisateur' par défaut, jamais choisi par le client

        return response()->json(['user' => $user, 'token' => $user->createToken('mobile')->plainTextToken], 201);
    }

    /** Profil client rapide : crée un compte léger sans mot de passe, lié à l'appareil. */
    public function client(Request $request)
    {
        $data = $request->validate(['nom' => 'required|string|max:120', 'telephone' => 'nullable|string|max:30']);
        $user = User::create($data);

        return response()->json(['user' => $user, 'token' => $user->createToken('client')->plainTextToken], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        $key = 'login:'.strtolower($data['email']).'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages(['email' => 'Trop de tentatives. Réessayez dans une minute.']);
        }

        $user = User::where('email', $data['email'])->first();
        if (! $user || ! $user->password || ! Hash::check($data['password'], $user->password) || ! $user->actif) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['email' => 'Identifiants invalides.']);
        }
        RateLimiter::clear($key);

        return ['user' => $user->load('prison'), 'token' => $user->createToken('session')->plainTextToken];
    }

    public function me(Request $request)
    {
        return $request->user()->load('prison');
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function profile(Request $request)
    {
        $data = $request->validate([
            'nom' => 'sometimes|string|max:120',
            'telephone' => 'sometimes|nullable|string|max:30',
            'avatar_url' => 'sometimes|nullable|string|max:500',
            'expo_push_token' => 'sometimes|nullable|string|max:255',
        ]);
        $user = $request->user();
        if (array_key_exists('telephone', $data) && $data['telephone'] !== $user->telephone) {
            $user->telephone_verifie = false;
        }
        $user->fill($data)->save();

        return $user;
    }

    public function uploadIdentity(Request $request)
    {
        $request->validate(['piece' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120']);
        $user = $request->user();
        // Disque privé : jamais exposé publiquement
        $user->piece_identite_path = $request->file('piece')->store("identites/{$user->id}", 'local');
        $user->save();

        return response()->json(['message' => 'Pièce d\'identité enregistrée.']);
    }
}
