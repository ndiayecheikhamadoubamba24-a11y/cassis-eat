<?php

namespace Tests\Feature;

use App\Models\CagnotteMouvement;
use App\Models\Commande;
use App\Models\Detenu;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use LogicException;
use Tests\TestCase;

class SecuriteEtWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-22 10:00', 'Africa/Dakar'));
        config(['services.paiement.simulation' => true]);
    }

    private function user(string $email): User
    {
        return User::where('email', $email)->firstOrFail();
    }

    public function test_les_routes_d_ecriture_exigent_une_authentification(): void
    {
        $this->postJson('/api/prisons', [])->assertUnauthorized();
        $this->postJson('/api/commandes', [])->assertUnauthorized();
        $this->postJson('/api/commandes/1/escrow')->assertUnauthorized();
        $this->postJson('/api/demandes-solidaires/1/finance')->assertUnauthorized();
        $this->getJson('/api/audit-logs')->assertUnauthorized();
        $this->putJson('/api/detenus/1/verify', [])->assertUnauthorized();
    }

    public function test_un_client_ne_peut_pas_administrer(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/prisons', ['nom' => 'X'])->assertForbidden();
        $this->getJson('/api/audit-logs')->assertForbidden();
        $this->postJson('/api/commandes/1/escrow')->assertForbidden();
        $this->putJson('/api/commandes/1/status', ['statut' => 'livree'])->assertForbidden();
    }

    public function test_l_inscription_ne_permet_pas_de_choisir_son_role(): void
    {
        $this->postJson('/api/auth/register', ['nom' => 'Pirate', 'email' => 'p@x.sn', 'password' => 'motdepasse1', 'role' => 'admin'])
            ->assertCreated()->assertJsonPath('user.role', 'utilisateur');
    }

    public function test_le_regime_alimentaire_est_masque_selon_le_role(): void
    {
        $detenu = Detenu::where('nom', 'Babacar Ndiaye')->first();

        Sanctum::actingAs($this->user('rebeuss@cassis.test'));
        $this->getJson("/api/detenus/{$detenu->id}")->assertJsonPath('regime_alimentaire', 'diabetique');

        Sanctum::actingAs($this->user('comptable@cassis.test'));
        $this->getJson("/api/detenus/{$detenu->id}")->assertJsonPath('regime_alimentaire', null);

        $repRufisque = User::factory()->role('representant_prison', 2)->create();
        Sanctum::actingAs($repRufisque);
        $this->getJson("/api/detenus/{$detenu->id}")->assertForbidden();
        $this->getJson('/api/detenus')->assertJsonMissing(['nom' => 'Babacar Ndiaye']);
    }

    public function test_le_representant_ne_verifie_que_sa_prison(): void
    {
        Sanctum::actingAs($this->user('rebeuss@cassis.test'));
        $fatou = Detenu::where('nom', 'Fatou Sarr')->first(); // Rufisque
        $this->putJson("/api/detenus/{$fatou->id}/verify", ['statut_verification' => 'verifie'])->assertForbidden();
    }

    public function test_le_grand_livre_de_la_cagnotte_est_inalterable(): void
    {
        $m = CagnotteMouvement::first();
        $this->expectException(LogicException::class);
        $m->update(['montant' => 1]);
    }

    public function test_le_prix_est_recalcule_cote_serveur_et_l_heure_limite_respectee(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $res = $this->postJson('/api/commandes', [
            'prison_id' => 1, 'detenu_id' => 1, 'mode_paiement' => 'wave', 'montant_total' => 1,
            'lignes' => [['produit_id' => 1, 'quantite' => 2], ['produit_id' => 6, 'quantite' => 1]],
        ])->assertCreated();
        $res->assertJsonPath('commande.montant_total', 5500)->assertJsonPath('commande.statut', 'en_attente_paiement');
        $this->assertStringContainsString('amount=5500', $res->json('paiement.checkout_url'));

        Carbon::setTestNow(Carbon::parse('2026-12-22 19:30', 'Africa/Dakar'));
        $this->postJson('/api/commandes', ['prison_id' => 1, 'detenu_id' => 1, 'mode_paiement' => 'wave', 'lignes' => [['produit_id' => 1, 'quantite' => 1]]])
            ->assertUnprocessable();
    }

    public function test_workflow_complet_commande_livraison_escrow(): void
    {
        $client = User::factory()->create();
        Sanctum::actingAs($client);
        $res = $this->postJson('/api/commandes', [
            'prison_id' => 1, 'detenu' => ['nom' => 'Nouveau Détenu', 'numero_cellule' => 'C-1'],
            'mode_paiement' => 'orange_money', 'telephone_paiement' => '771234567',
            'lignes' => [['produit_id' => 2, 'quantite' => 1]],
        ])->assertCreated();
        $id = $res->json('commande.id');
        $this->postJson('/api/paiements/'.$res->json('paiement.reference').'/simuler')->assertOk();
        $this->assertSame('payee', Commande::find($id)->statut);

        // Un client ne peut plus annuler une commande payée
        $this->postJson("/api/commandes/{$id}/annuler")->assertStatus(422);

        $livreur = $this->user('livreur@cassis.test');
        Sanctum::actingAs($this->user('admin@cassis.test'));
        $this->putJson("/api/commandes/{$id}/status", ['statut' => 'en_preparation', 'livreur_id' => $livreur->id])->assertOk();
        $this->postJson("/api/commandes/{$id}/escrow")->assertStatus(422); // séquestre bloqué tant que la commande n'est pas livrée
    }

    public function test_workflow_livreur_puis_validation_prison_libere_le_sequestre(): void
    {
        $client = User::factory()->create();
        Sanctum::actingAs($client);
        $res = $this->postJson('/api/commandes', ['prison_id' => 1, 'detenu_id' => 2, 'mode_paiement' => 'wave', 'lignes' => [['produit_id' => 1, 'quantite' => 1]]]);
        $id = $res->json('commande.id');
        $this->postJson('/api/paiements/'.$res->json('paiement.reference').'/simuler');

        $livreur = $this->user('livreur@cassis.test');
        Sanctum::actingAs($this->user('comptable@cassis.test'));
        $this->putJson("/api/commandes/{$id}/status", ['statut' => 'en_preparation', 'livreur_id' => $livreur->id])->assertOk();
        $this->postJson("/api/commandes/{$id}/escrow")->assertStatus(422); // pas encore livrée

        Sanctum::actingAs($livreur);
        $this->putJson("/api/commandes/{$id}/status", ['statut' => 'en_livraison'])->assertOk();
        $livraison = Commande::find($id)->livraison;
        $this->postJson("/api/livraisons/{$livraison->id}/complete", ['photo_base64' => self::PNG, 'signature_base64' => self::PNG, 'geo_latitude' => 14.66, 'geo_longitude' => -17.43])
            ->assertOk()->assertJsonPath('statut', 'a_valider');
        $this->assertFalse(Commande::find($id)->escrow_libere);

        // Un autre livreur ne peut pas déposer de preuve
        Sanctum::actingAs(User::factory()->role('livreur')->create());
        $this->postJson("/api/livraisons/{$livraison->id}/complete", ['photo_base64' => self::PNG, 'signature_base64' => self::PNG])->assertForbidden();

        Sanctum::actingAs($this->user('rebeuss@cassis.test'));
        $this->postJson("/api/livraisons/{$livraison->id}/valider", ['accepte' => true, 'note_qualite' => 5])->assertOk();
        $c = Commande::find($id);
        $this->assertSame('livree', $c->statut);
        $this->assertTrue($c->escrow_libere);
    }

    public function test_financement_solidaire_debite_la_cagnotte(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $id = $this->postJson('/api/demandes-solidaires', ['prison_id' => 1, 'nom' => 'Détenu Isolé', 'motif' => 'Aucune famille, aucune visite depuis 6 mois'])
            ->assertCreated()->json('id');
        $this->postJson('/api/demandes-solidaires', ['prison_id' => 1, 'nom' => 'Autre Détenu', 'motif' => 'Deuxième demande le même jour'])
            ->assertStatus(429);

        $avant = CagnotteMouvement::solde();
        Sanctum::actingAs($this->user('comptable@cassis.test'));
        $this->postJson("/api/demandes-solidaires/{$id}/finance")->assertOk()->assertJsonPath('statut', 'financee');
        $this->assertSame($avant - 2500, CagnotteMouvement::solde());
        $this->postJson("/api/demandes-solidaires/{$id}/finance")->assertStatus(422);
    }

    public function test_webhook_refuse_une_signature_invalide(): void
    {
        config(['services.paiement.webhook_secret' => 'secret']);
        $this->postJson('/api/paiements/webhook', ['reference' => 'X', 'status' => 'success'], ['X-Signature' => 'faux'])->assertUnauthorized();
    }

    public function test_abonnement_tarif_calcule(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/abonnements', ['type_abonnement' => 'cagnotte_solidaire', 'formule' => 'mensuel_30d', 'mode_paiement' => 'wave'])
            ->assertCreated()->assertJsonPath('abonnement.prix_total', 67500);
        $this->postJson('/api/abonnements', ['type_abonnement' => 'cagnotte_solidaire', 'formule' => 'custom', 'jours' => 3, 'mode_paiement' => 'wave'])
            ->assertJsonPath('abonnement.prix_total', 7500);
    }
}
