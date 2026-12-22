<?php

namespace Database\Seeders;

use App\Models\CagnotteMouvement;
use App\Models\Detenu;
use App\Models\Prison;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $prisons = [
            ["Maison d'Arrêt et de Correction de Rebeuss", 'Dakar', 14.6678, -17.4372, '19:00', '20:00'],
            ["Maison d'Arrêt des Femmes de Rufisque", 'Rufisque', 14.7161, -17.2738, '19:00', '20:00'],
            ['Camp Pénal de Liberté 6', 'Dakar', 14.7214, -17.4589, '19:00', '20:00'],
            ['Quartier Spécial de Cap Manuel', 'Dakar', 14.6542, -17.4321, '19:00', '20:00'],
            ['Centre de Réinsertion de Fort B (Hann)', 'Dakar', 14.7102, -17.4320, '19:00', '20:00'],
            ["Maison d'Arrêt et de Correction de Thiès", 'Thiès', 14.7903, -16.9260, '18:30', '19:30'],
            ["Maison d'Arrêt et de Correction de Saint-Louis", 'Saint-Louis', 16.0245, -16.5008, '18:00', '19:00'],
            ["Maison d'Arrêt et de Correction de Kaolack", 'Kaolack', 14.1500, -16.0833, '18:00', '19:00'],
        ];
        foreach ($prisons as [$nom, $ville, $lat, $lng, $limite, $livraison]) {
            Prison::create(['nom' => $nom, 'ville' => $ville, 'latitude' => $lat, 'longitude' => $lng, 'heure_limite_commande' => $limite, 'heure_livraison' => $livraison]);
        }

        $img = fn (string $id) => "https://images.unsplash.com/photo-{$id}?w=600&h=400&fit=crop";
        $produits = [
            ['repas', 'Thiéboudienne', 'Riz au poisson et légumes frais', 2500, ['normal'], '1604329760661-e71dc83f8f26'],
            ['repas', 'Poulet Yassa', 'Poulet mariné oignons-citron, riz blanc', 2500, ['normal', 'diabetique'], '1598103442097-8b74394b95c6'],
            ['repas', 'Mafé', 'Ragoût sauce arachide et riz', 2500, ['normal'], '1574484284002-952d92456975'],
            ['repas', 'Poisson grillé & légumes vapeur', 'Menu adapté aux diabétiques', 3000, ['normal', 'diabetique', 'autre'], '1512621776951-a57141f2eefd'],
            ['repas', 'Sandwich complet', 'Pain, viande et crudités', 1500, ['normal'], '1528735602780-2552fd46c7af'],
            ['boisson', 'Eau minérale 1,5 L', 'Bouteille scellée', 500, ['normal', 'diabetique', 'autre'], '1548839140-29a749e1cf4d'],
            ['boisson', 'Jus de bissap', 'Sans sucre ajouté', 800, ['normal', 'diabetique'], '1544145945-f90425340c7e'],
            ['hygiene', 'Kit hygiène', 'Savon, dentifrice et brosse à dents', 3500, ['normal', 'diabetique', 'autre'], '1584305574647-0cc949a2bb9f'],
            ['hygiene', 'Savon', 'Pain de savon 200 g', 500, ['normal', 'diabetique', 'autre'], '1600857544200-b2f666a9a2ec'],
        ];
        foreach ($produits as [$type, $nom, $desc, $prix, $regimes, $photo]) {
            Produit::create(['type' => $type, 'nom' => $nom, 'description' => $desc, 'prix' => $prix, 'regime_compatible' => $regimes, 'image_url' => $img($photo)]);
        }

        // Comptes de démonstration (mot de passe : voir DEMO_PASSWORD dans .env, par défaut "cassis-demo-2026")
        $pwd = env('DEMO_PASSWORD', 'cassis-demo-2026');
        foreach ([
            ['Admin Cassis', 'admin@cassis.test', 'admin', null],
            ['Awa Comptable', 'comptable@cassis.test', 'comptable', null],
            ['Moussa Livreur', 'livreur@cassis.test', 'livreur', null],
            ['Représentant Rebeuss', 'rebeuss@cassis.test', 'representant_prison', 1],
        ] as [$nom, $email, $role, $prison]) {
            $u = new User(['nom' => $nom, 'email' => $email, 'password' => $pwd]);
            $u->role = $role;
            $u->prison_id = $prison;
            $u->save();
        }

        foreach ([['Babacar Ndiaye', 1, 'A-12', 'diabetique'], ['Ousmane Fall', 1, 'B-04', 'normal'], ['Fatou Sarr', 2, 'F-07', 'normal']] as [$nom, $p, $cell, $reg]) {
            $d = new Detenu(['nom' => $nom, 'prison_id' => $p, 'numero_cellule' => $cell, 'regime_alimentaire' => $reg]);
            $d->statut_verification = 'verifie';
            $d->save();
        }

        CagnotteMouvement::create(['type' => 'contribution', 'montant' => 148200, 'description' => 'Solde initial', 'mode_paiement' => 'wave']);
    }
}
