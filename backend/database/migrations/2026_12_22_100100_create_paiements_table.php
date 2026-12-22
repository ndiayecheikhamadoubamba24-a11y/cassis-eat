<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paiements', function (Blueprint $t) {
            $t->id();
            $t->string('reference')->unique();
            $t->string('objet_type'); // commande | contribution | abonnement
            $t->unsignedBigInteger('objet_id')->nullable();
            $t->unsignedInteger('montant');
            $t->string('mode_paiement');
            $t->string('telephone')->nullable();
            $t->string('statut')->default('en_attente'); // en_attente | reussi | echoue
            $t->foreignId('utilisateur_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('transaction_prestataire')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paiements');
    }
};
