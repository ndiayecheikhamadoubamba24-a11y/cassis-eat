<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detenus', function (Blueprint $t) {
            $t->id();
            $t->foreignId('prison_id')->constrained('prisons');
            $t->string('nom');
            $t->string('numero_cellule')->default('');
            $t->string('regime_alimentaire')->default('normal');
            $t->string('statut_verification')->default('a_verifier');
            $t->foreignId('verifie_par')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('verifie_le')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->index(['prison_id', 'nom']);
        });

        Schema::create('produits', function (Blueprint $t) {
            $t->id();
            $t->string('type');
            $t->string('nom');
            $t->text('description')->nullable();
            $t->unsignedInteger('prix');
            $t->json('regime_compatible');
            $t->string('image_url')->nullable();
            $t->boolean('actif')->default(true);
            $t->timestamps();
        });

        Schema::create('commandes', function (Blueprint $t) {
            $t->id();
            $t->string('reference')->unique();
            $t->foreignId('utilisateur_id')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('prison_id')->constrained('prisons');
            $t->foreignId('detenu_id')->constrained('detenus');
            $t->foreignId('livreur_id')->nullable()->constrained('users')->nullOnDelete();
            $t->unsignedInteger('montant_total');
            $t->string('type')->default('standard');
            $t->string('statut')->default('en_attente_paiement');
            $t->string('mode_paiement');
            $t->string('telephone_paiement')->nullable();
            $t->boolean('escrow_libere')->default(false);
            $t->timestamps();
            $t->index(['statut', 'prison_id']);
        });

        Schema::create('commande_lignes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('commande_id')->constrained('commandes')->cascadeOnDelete();
            $t->foreignId('produit_id')->constrained('produits');
            $t->unsignedInteger('quantite');
            $t->unsignedInteger('prix_unitaire');
        });

        Schema::create('demandes_solidaires', function (Blueprint $t) {
            $t->id();
            $t->foreignId('detenu_id')->constrained('detenus');
            $t->foreignId('signale_par')->nullable()->constrained('users')->nullOnDelete();
            $t->string('origine')->default('demande');
            $t->text('motif');
            $t->string('statut')->default('en_attente');
            $t->foreignId('commande_id')->nullable()->constrained('commandes')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('cagnotte_mouvements', function (Blueprint $t) {
            $t->id();
            $t->string('type');
            $t->unsignedInteger('montant');
            $t->string('description')->nullable();
            $t->string('mode_paiement')->nullable();
            $t->foreignId('commande_id')->nullable()->constrained('commandes')->nullOnDelete();
            $t->foreignId('demande_solidaire_id')->nullable()->constrained('demandes_solidaires')->nullOnDelete();
            $t->foreignId('utilisateur_id')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('created_at')->useCurrent();
        });

        Schema::create('livraisons', function (Blueprint $t) {
            $t->id();
            $t->foreignId('commande_id')->unique()->constrained('commandes')->cascadeOnDelete();
            $t->foreignId('livreur_id')->constrained('users');
            $t->string('statut')->default('en_attente');
            $t->string('signature_path')->nullable();
            $t->string('photo_path')->nullable();
            $t->foreignId('valide_par')->nullable()->constrained('users')->nullOnDelete();
            $t->decimal('geo_latitude', 9, 6)->nullable();
            $t->decimal('geo_longitude', 9, 6)->nullable();
            $t->unsignedTinyInteger('note_qualite')->nullable();
            $t->text('commentaire_qualite')->nullable();
            $t->timestamp('livree_at')->nullable();
            $t->timestamps();
        });

        Schema::create('abonnements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('utilisateur_id')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('detenu_id')->nullable()->constrained('detenus')->nullOnDelete();
            $t->foreignId('prison_id')->nullable()->constrained('prisons')->nullOnDelete();
            $t->string('type_abonnement');
            $t->string('formule');
            $t->unsignedInteger('nombre_repas_total');
            $t->unsignedInteger('repas_livres_count')->default(0);
            $t->unsignedInteger('prix_total');
            $t->string('mode_paiement');
            $t->string('statut')->default('actif');
            $t->date('date_debut');
            $t->date('date_fin');
            $t->timestamps();
        });

        Schema::create('notifications_internes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('utilisateur_id')->constrained('users')->cascadeOnDelete();
            $t->string('titre');
            $t->text('message');
            $t->boolean('lue')->default(false);
            $t->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('action');
            $t->string('cible_table')->nullable();
            $t->string('cible_id')->nullable();
            $t->json('details')->nullable();
            $t->string('ip_address', 45)->nullable();
            $t->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'notifications_internes', 'abonnements', 'livraisons', 'cagnotte_mouvements',
            'demandes_solidaires', 'commande_lignes', 'commandes', 'produits', 'detenus'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
