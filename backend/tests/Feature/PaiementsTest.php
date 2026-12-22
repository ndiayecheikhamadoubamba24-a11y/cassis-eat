<?php

namespace Tests\Feature;

use App\Models\Abonnement;
use App\Models\CagnotteMouvement;
use App\Models\Commande;
use App\Models\Paiement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaiementsTest extends TestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-22 10:00', 'Africa/Dakar'));
        config(['services.paiement.mode' => 'auto', 'services.paiement.public_url' => 'https://api.cassis.test']);
        Http::preventStrayRequests();
    }

    private function commander(string $mode = 'wave')
    {
        Sanctum::actingAs(User::factory()->create());

        return $this->postJson('/api/commandes', ['prison_id' => 1, 'detenu_id' => 1, 'mode_paiement' => $mode, 'lignes' => [['produit_id' => 1, 'quantite' => 2]]])
            ->assertCreated();
    }

    // ---------- Simulation (sans compte marchand) ----------

    public function test_sans_cles_la_page_de_paiement_de_test_est_utilisee(): void
    {
        $res = $this->commander('orange_money');
        $this->assertSame('simulation', $res->json('paiement.prestataire'));
        $url = $res->json('paiement.checkout_url');

        $this->get($url)->assertOk()->assertSee('5 000 FCFA');
        $this->get(preg_replace('/signature=\w+/', 'signature=falsifiee', $url))->assertForbidden();

        $this->post($url, ['action' => 'payer'])->assertRedirect();
        $this->assertSame('payee', Commande::find($res->json('commande.id'))->statut);
        $this->getJson('/api/paiements/'.$res->json('paiement.reference'))->assertJsonPath('statut', 'reussi');
    }

    public function test_un_paiement_refuse_annule_la_commande_et_n_est_applique_qu_une_fois(): void
    {
        $res = $this->commander('free_money');
        $url = $res->json('paiement.checkout_url');
        $this->post($url, ['action' => 'refuser']);
        $this->post($url, ['action' => 'payer']); // trop tard : déjà refusé
        $this->assertSame('annulee', Commande::find($res->json('commande.id'))->statut);
    }

    public function test_la_page_de_retour_renvoie_vers_l_application(): void
    {
        $res = $this->commander('carte');
        $this->get('/paiement/retour?ref='.$res->json('paiement.reference'))->assertOk()->assertSee('delicecarceral://paiement?ref=', false);
    }

    // ---------- Wave ----------

    public function test_wave_cree_une_session_puis_confirme_par_interrogation(): void
    {
        config(['services.wave.api_key' => 'wave_sn_prod_test']);
        Http::fake([
            'api.wave.com/v1/checkout/sessions' => Http::response(['id' => 'cos-abc', 'wave_launch_url' => 'https://pay.wave.com/c/cos-abc', 'checkout_status' => 'open']),
            'api.wave.com/v1/checkout/sessions/cos-abc' => Http::response(['id' => 'cos-abc', 'amount' => '5000', 'currency' => 'XOF', 'checkout_status' => 'complete', 'payment_status' => 'succeeded', 'transaction_id' => 'T123']),
        ]);

        $res = $this->commander('wave');
        $res->assertJsonPath('paiement.prestataire', 'wave')->assertJsonPath('paiement.checkout_url', 'https://pay.wave.com/c/cos-abc');
        Http::assertSent(fn (Request $r) => $r->url() === 'https://api.wave.com/v1/checkout/sessions'
            && $r['amount'] === '5000' && $r['currency'] === 'XOF' && $r->hasHeader('Authorization', 'Bearer wave_sn_prod_test')
            && str_starts_with($r['success_url'], 'https://api.cassis.test/paiement/retour'));

        $this->getJson('/api/paiements/'.$res->json('paiement.reference'))->assertJsonPath('statut', 'reussi');
        $this->assertSame('payee', Commande::find($res->json('commande.id'))->statut);
    }

    public function test_wave_refuse_un_montant_qui_ne_correspond_pas(): void
    {
        config(['services.wave.api_key' => 'k']);
        Http::fake([
            'api.wave.com/v1/checkout/sessions' => Http::response(['id' => 'cos-x', 'wave_launch_url' => 'https://pay.wave.com/c/cos-x']),
            'api.wave.com/v1/checkout/sessions/cos-x' => Http::response(['amount' => '100', 'currency' => 'XOF', 'payment_status' => 'succeeded', 'checkout_status' => 'complete']),
        ]);
        $res = $this->commander('wave');
        $this->getJson('/api/paiements/'.$res->json('paiement.reference'))->assertJsonPath('statut', 'echoue');
    }

    public function test_wave_erreur_a_la_creation_renvoie_un_message_clair(): void
    {
        config(['services.wave.api_key' => 'k']);
        Http::fake(['api.wave.com/*' => Http::response(['code' => 'invalid-auth', 'message' => 'Invalid API key'], 401)]);
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/commandes', ['prison_id' => 1, 'detenu_id' => 1, 'mode_paiement' => 'wave', 'lignes' => [['produit_id' => 1, 'quantite' => 1]]])
            ->assertStatus(502)->assertJsonPath('message', 'Wave : Invalid API key');
        $this->assertSame(0, Commande::count()); // rien n'est créé si le prestataire refuse
    }

    public function test_webhook_wave_signe_credite_la_cagnotte(): void
    {
        config(['services.wave.api_key' => 'k', 'services.wave.webhook_secret' => 'wave_sn_WHS_secret']);
        Http::fake(['api.wave.com/v1/checkout/sessions' => Http::response(['id' => 'cos-d', 'wave_launch_url' => 'https://pay.wave.com/c/cos-d'])]);
        Sanctum::actingAs(User::factory()->create());
        $ref = $this->postJson('/api/cagnotte/contribuer', ['montant' => 10000, 'mode_paiement' => 'wave'])->assertCreated()->json('reference');
        $avant = CagnotteMouvement::solde();

        $corps = json_encode(['id' => 'EV_1', 'type' => 'checkout.session.completed', 'data' => [
            'id' => 'cos-d', 'amount' => '10000', 'currency' => 'XOF', 'client_reference' => $ref, 'checkout_status' => 'complete', 'payment_status' => 'succeeded', 'transaction_id' => 'T9',
        ]]);
        $t = (string) time();
        $envoyer = fn (string $sig) => $this->call('POST', '/api/paiements/webhook/wave', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_WAVE_SIGNATURE' => $sig], $corps);

        $envoyer("t={$t},v1=".hash_hmac('sha256', $t.$corps, 'mauvais_secret'))->assertUnauthorized();
        $vieux = (string) (time() - 3600);
        $envoyer("t={$vieux},v1=".hash_hmac('sha256', $vieux.$corps, 'wave_sn_WHS_secret'))->assertUnauthorized();
        $this->assertSame($avant, CagnotteMouvement::solde());

        $envoyer("t={$t},v1=".hash_hmac('sha256', $t.$corps, 'wave_sn_WHS_secret'))->assertOk();
        $envoyer("t={$t},v1=".hash_hmac('sha256', $t.$corps, 'wave_sn_WHS_secret'))->assertOk(); // doublon ignoré
        $this->assertSame($avant + 10000, CagnotteMouvement::solde());
    }

    // ---------- PayDunya ----------

    public function test_paydunya_cree_une_facture_et_revérifie_le_statut_a_la_notification(): void
    {
        config(['services.paydunya.master_key' => 'mk', 'services.paydunya.private_key' => 'pk', 'services.paydunya.public_key' => 'pub', 'services.paydunya.token' => 'tk']);
        Http::fake([
            'app.paydunya.com/sandbox-api/v1/checkout-invoice/create' => Http::response(['response_code' => '00', 'response_text' => 'https://paydunya.com/sandbox-checkout/invoice/tok123', 'token' => 'tok123']),
            'app.paydunya.com/sandbox-api/v1/checkout-invoice/confirm/tok123' => Http::sequence()
                ->push(['status' => 'pending', 'invoice' => ['total_amount' => 5000]])
                ->push(['status' => 'completed', 'invoice' => ['total_amount' => 5000]]),
        ]);

        $res = $this->commander('orange_money');
        $res->assertJsonPath('paiement.prestataire', 'paydunya')->assertJsonPath('paiement.checkout_url', 'https://paydunya.com/sandbox-checkout/invoice/tok123');
        Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/checkout-invoice/create') && $r->hasHeader('PAYDUNYA-MASTER-KEY', 'mk')
            && $r['invoice']['total_amount'] === 5000 && $r['actions']['callback_url'] === 'https://api.cassis.test/api/paiements/webhook/paydunya');

        // Une notification ne suffit pas : on revérifie chez PayDunya (encore « pending » ici)
        $this->postJson('/api/paiements/webhook/paydunya', ['data' => ['invoice' => ['token' => 'tok123'], 'status' => 'completed']])->assertOk();
        $this->assertSame('en_attente_paiement', Commande::find($res->json('commande.id'))->statut);

        $this->postJson('/api/paiements/webhook/paydunya', ['data' => ['invoice' => ['token' => 'tok123']]])->assertOk();
        $this->assertSame('payee', Commande::find($res->json('commande.id'))->statut);
    }

    public function test_en_production_un_moyen_non_configure_est_refuse(): void
    {
        $this->app['env'] = 'production';
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/cagnotte/contribuer', ['montant' => 2500, 'mode_paiement' => 'carte'])->assertStatus(502);
        $this->assertSame(0, Paiement::count());
    }

    // ---------- Abonnements ----------

    public function test_parrainage_paye_alimente_la_cagnotte(): void
    {
        config(['services.paiement.mode' => 'simulation']);
        Sanctum::actingAs(User::factory()->create());
        $avant = CagnotteMouvement::solde();
        $res = $this->postJson('/api/abonnements', ['type_abonnement' => 'cagnotte_solidaire', 'formule' => 'hebdo_7d', 'mode_paiement' => 'wave'])->assertCreated();
        $this->post($res->json('paiement.checkout_url'), ['action' => 'payer']);
        $this->assertSame($avant + 15750, CagnotteMouvement::solde());
        $this->assertSame('actif', Abonnement::first()->statut);
    }

    public function test_abonnement_detenu_genere_un_repas_par_jour_et_compte_les_livraisons(): void
    {
        config(['services.paiement.mode' => 'simulation']);
        $client = User::factory()->create();
        Sanctum::actingAs($client);
        $res = $this->postJson('/api/abonnements', ['type_abonnement' => 'detenu', 'formule' => 'custom', 'jours' => 2, 'detenu_id' => 1, 'mode_paiement' => 'orange_money'])->assertCreated();

        $this->artisan('abonnements:generer-repas')->assertSuccessful();
        $this->assertSame(0, Commande::count()); // pas encore payé

        $this->post($res->json('paiement.checkout_url'), ['action' => 'payer']);
        $this->artisan('abonnements:generer-repas')->assertSuccessful();
        $this->artisan('abonnements:generer-repas')->assertSuccessful(); // pas de doublon le même jour
        $this->assertSame(1, Commande::count());
        $c = Commande::first();
        $this->assertSame('payee', $c->statut);
        $this->assertSame(2500, $c->montant_total);
        // Babacar est diabétique : le repas choisi doit être compatible
        $this->assertContains('diabetique', $c->lignes()->first()->produit->regime_compatible);

        // Livraison complète → le compteur de l'abonnement avance
        $livreur = User::where('email', 'livreur@cassis.test')->first();
        Sanctum::actingAs(User::where('email', 'admin@cassis.test')->first());
        $this->putJson("/api/commandes/{$c->id}/status", ['statut' => 'en_preparation', 'livreur_id' => $livreur->id])->assertOk();
        Sanctum::actingAs($livreur);
        $this->putJson("/api/commandes/{$c->id}/status", ['statut' => 'en_livraison'])->assertOk();
        $this->postJson("/api/livraisons/{$c->livraison->id}/complete", ['photo_base64' => self::PNG, 'signature_base64' => self::PNG])->assertOk();
        Sanctum::actingAs(User::where('email', 'rebeuss@cassis.test')->first());
        $this->postJson("/api/livraisons/{$c->livraison->id}/valider", ['accepte' => true, 'note_qualite' => 4])->assertOk();
        $this->assertSame(1, Abonnement::first()->repas_livres_count);

        // Lendemain : 2e et dernier repas
        Carbon::setTestNow(Carbon::parse('2026-12-23 10:00', 'Africa/Dakar'));
        $this->artisan('abonnements:generer-repas')->assertSuccessful();
        Carbon::setTestNow(Carbon::parse('2026-12-24 10:00', 'Africa/Dakar'));
        $this->artisan('abonnements:generer-repas')->assertSuccessful();
        $this->assertSame(2, Commande::count());
    }

    // ---------- Demandes solidaires ----------

    public function test_demande_solidaire_financee_cree_un_repas_livrable_et_debite_la_cagnotte(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $id = $this->postJson('/api/demandes-solidaires', ['prison_id' => 1, 'detenu_id' => 1, 'motif' => 'Aucune visite depuis six mois, sans ressources.'])->assertCreated()->json('id');
        $this->postJson('/api/demandes-solidaires', ['prison_id' => 1, 'detenu_id' => 1, 'motif' => 'Deuxième demande le même jour.'])->assertStatus(429);

        $avant = CagnotteMouvement::solde();
        Sanctum::actingAs(User::where('email', 'comptable@cassis.test')->first());
        $this->postJson("/api/demandes-solidaires/{$id}/finance")->assertOk()->assertJsonPath('statut', 'financee');
        $this->postJson("/api/demandes-solidaires/{$id}/finance")->assertUnprocessable(); // pas deux fois

        $this->assertSame($avant - 2500, CagnotteMouvement::solde());
        $c = Commande::where('type', 'solidaire')->firstOrFail();
        $this->assertSame('payee', $c->statut);
        $this->assertSame(1, $c->lignes()->count());
        $this->assertContains('diabetique', $c->lignes()->first()->produit->regime_compatible);
    }
}
