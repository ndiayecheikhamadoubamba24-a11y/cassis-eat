<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('paiements', function (Blueprint $t) {
            $t->string('prestataire')->nullable()->after('mode_paiement'); // wave | paydunya | simulation
            $t->string('prestataire_ref')->nullable()->index()->after('prestataire'); // id session Wave / token PayDunya
            $t->text('checkout_url')->nullable()->after('prestataire_ref');
            $t->string('erreur')->nullable();
        });

        Schema::table('commandes', function (Blueprint $t) {
            $t->foreignId('abonnement_id')->nullable()->after('detenu_id')->constrained('abonnements')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('commandes', fn (Blueprint $t) => $t->dropConstrainedForeignId('abonnement_id'));
        Schema::table('paiements', fn (Blueprint $t) => $t->dropColumn(['prestataire', 'prestataire_ref', 'checkout_url', 'erreur']));
    }
};
