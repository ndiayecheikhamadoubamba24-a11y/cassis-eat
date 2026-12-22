<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prisons', function (Blueprint $t) {
            $t->id();
            $t->string('nom');
            $t->string('ville');
            $t->string('adresse')->nullable();
            $t->string('telephone')->nullable();
            $t->decimal('latitude', 9, 6);
            $t->decimal('longitude', 9, 6);
            $t->string('heure_limite_commande', 5)->default('19:00');
            $t->string('heure_livraison', 5)->default('20:00');
            $t->boolean('actif')->default(true);
            $t->timestamps();
        });

        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('nom');
            $t->string('email')->nullable()->unique();
            $t->string('telephone')->nullable();
            $t->boolean('telephone_verifie')->default(false);
            $t->string('role')->default('utilisateur');
            $t->foreignId('prison_id')->nullable()->constrained('prisons')->nullOnDelete();
            $t->string('piece_identite_path')->nullable();
            $t->string('avatar_url')->nullable();
            $t->string('expo_push_token')->nullable();
            $t->boolean('actif')->default(true);
            $t->timestamp('email_verified_at')->nullable();
            $t->string('password')->nullable();
            $t->rememberToken();
            $t->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $t) {
            $t->string('email')->primary();
            $t->string('token');
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $t) {
            $t->string('id')->primary();
            $t->foreignId('user_id')->nullable()->index();
            $t->string('ip_address', 45)->nullable();
            $t->text('user_agent')->nullable();
            $t->longText('payload');
            $t->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
        Schema::dropIfExists('prisons');
    }
};
