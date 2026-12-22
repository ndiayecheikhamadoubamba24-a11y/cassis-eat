# Cassis Eats — un projet Délice Carcéral

> « Nourrir avec dignité »

Plateforme foodtech solidaire pour faire livrer des repas et des kits d'hygiène à des personnes détenues au Sénégal. Elle comprend aussi une cagnotte qui finance des repas pour les détenus isolés.

| Dossier | Contenu | Technologies |
|---|---|---|
| `shared/` | Types, énumérations, couleurs et règles métier communes | TypeScript |
| `backend/` | API REST, **source de vérité unique** | Laravel 12, Sanctum, SQLite/PostgreSQL |
| `web/` | Back-office : admin, comptable, représentant prison, livreur | React 19, Vite, Tailwind 4, Recharts |
| `mobile/` | Application client et livreur | Expo Router, React Native |
| `supabase/` | Schéma PostgreSQL de référence avec RLS (optionnel) | SQL |

## Démarrage rapide

```bash
# 1. API
cd backend
composer install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000

# 2. Back-office web (dans un autre terminal)
cd web && npm install && npm run dev        # http://localhost:5173

# 3. Mobile (dans un autre terminal)
cd mobile && npm install
cp .env.example .env                        # mettre l'IP locale du PC
npx expo start
```

Comptes de démonstration (mot de passe `cassis-demo-2026`, modifiable avec `DEMO_PASSWORD`) :
`admin@cassis.test`, `comptable@cassis.test`, `livreur@cassis.test`, `rebeuss@cassis.test` (représentant de Rebeuss).

## Tests

```bash
cd backend && php artisan test     # sécurité + workflow commande → livraison → séquestre
cd web && npm test                 # règles métier partagées + onglets par rôle
cd mobile && npx tsc --noEmit
```

## Cycle d'une commande

1. Le client choisit la prison, le détenu et les produits. Le serveur recalcule les prix et vérifie l'heure limite.
2. Le paiement est créé (Wave / Orange Money / Free Money). Le webhook signé du prestataire fait passer la commande à `payee`.
3. Un admin ou un comptable assigne un livreur et passe la commande en `en_preparation`.
4. Le livreur récupère le colis (`en_livraison`), puis dépose une photo, une signature et sa position GPS. Hors-ligne, la preuve est mise en file SQLite et envoyée automatiquement plus tard.
5. Le représentant de la prison contrôle les preuves et valide la remise (note 1 à 5). La commande passe à `livree` et le **séquestre est libéré**.

## Sécurité (corrige les points critiques du cahier des charges)

- **Toutes** les routes d'écriture exigent `auth:sanctum` et un rôle (middleware `role:`). Seules les lectures du catalogue, des prisons et de la cagnotte sont publiques.
- Un client ne peut jamais choisir son rôle. Seul un admin crée des collaborateurs, avec un mot de passe généré.
- Le régime alimentaire (donnée de santé) n'est visible que par l'admin, le représentant de la prison concernée et le livreur assigné.
- Le grand livre de la cagnotte est en écriture seule (modification et suppression bloquées dans le modèle et dans la RLS).
- Le séquestre ne peut être libéré qu'après une livraison validée.
- Un paiement n'est validé qu'après vérification auprès du prestataire : webhook Wave signé (`Wave-Signature`), statut PayDunya revérifié par l'API, montant contrôlé.
- Pièces d'identité et preuves de livraison sont sur un stockage privé, téléchargeables uniquement par les rôles habilités.
- Les actions sensibles sont journalisées dans `audit_logs`, consultable dans le back-office.
- Les énumérations de la cagnotte sont unifiées : `contribution` / `allocation` / `depense`.

## Paiements

| Moyen | Prestataire | Ce qu'il faut |
|---|---|---|
| Wave | API Checkout Wave | `WAVE_API_KEY` et `WAVE_WEBHOOK_SECRET` (Business Portal Wave → Développeur) |
| Orange Money, Mixx / Free Money, carte bancaire | PayDunya | `PAYDUNYA_MASTER_KEY`, `PAYDUNYA_PUBLIC_KEY`, `PAYDUNYA_PRIVATE_KEY`, `PAYDUNYA_TOKEN` (tableau de bord PayDunya) |

- **Sans clés** (développement), l'API affiche une **page de paiement de test** : on y confirme ou refuse le paiement, sans argent réel. En production, un moyen non configuré est refusé.
- `PAIEMENT_PUBLIC_URL` doit être l'adresse HTTPS publique de l'API : Wave et PayDunya y renvoient le client et les notifications.
- Webhooks à déclarer : `https://<api>/api/paiements/webhook/wave` (Wave, stratégie « Signing secret ») et `https://<api>/api/paiements/webhook/paydunya` (envoyé automatiquement à PayDunya).
- `PAYDUNYA_MODE=test` utilise le bac à sable PayDunya ; passer à `live` pour encaisser réellement.
- Le paiement réussi passe la commande à `payee`, crédite la cagnotte (don ou parrainage) ou active l'abonnement.
- Abonnements pour un détenu : `php artisan schedule:work` (ou une tâche cron `php artisan schedule:run` chaque minute) crée chaque matin à 8 h la commande du repas du jour.

## Avant la production

- Renseigner les clés Wave et PayDunya (`PAYDUNYA_MODE=live`), `APP_ENV=production`, PostgreSQL, HTTPS, `PAIEMENT_PUBLIC_URL` et `EXPO_PUBLIC_API_URL`.
- Tester un vrai paiement de petit montant avec chaque moyen avant l'ouverture.
- Brancher un fournisseur SMS pour vérifier les numéros (OTP) et l'API Expo Push pour les notifications.
- Ajouter les logos officiels des moyens de paiement dans `mobile/assets/`.
