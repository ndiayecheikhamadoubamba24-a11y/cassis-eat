<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLES = ['utilisateur', 'admin', 'livreur', 'representant_prison', 'comptable'];

    protected $attributes = ['role' => 'utilisateur', 'actif' => true, 'telephone_verifie' => false];

    protected $fillable = ['nom', 'email', 'telephone', 'password', 'avatar_url', 'expo_push_token'];

    protected $hidden = ['password', 'remember_token', 'piece_identite_path'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'telephone_verifie' => 'boolean',
            'actif' => 'boolean',
        ];
    }

    public function prison(): BelongsTo
    {
        return $this->belongsTo(Prison::class);
    }

    public function hasRole(string ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }
}
