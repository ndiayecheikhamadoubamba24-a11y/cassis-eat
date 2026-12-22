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
echo "PAIEMENT_SIMULATION=true" >> .env      # développement uniquement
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
- Les webhooks de paiement sont signés en HMAC SHA-256 (`PAIEMENT_WEBHOOK_SECRET`).
- Pièces d'identité et preuves de livraison sont sur un stockage privé, téléchargeables uniquement par les rôles habilités.
- Les actions sensibles sont journalisées dans `audit_logs`, consultable dans le back-office.
- Les énumérations de la cagnotte sont unifiées : `contribution` / `allocation` / `depense`.

## Avant la production

- Remplacer le lien marchand Wave par l'API Checkout Wave et des webhooks signés (et faire de même pour Orange Money / PayDunya).
- Mettre `PAIEMENT_SIMULATION=false`, configurer PostgreSQL, HTTPS et `EXPO_PUBLIC_API_URL`.
- Brancher un fournisseur SMS pour vérifier les numéros (OTP) et l'API Expo Push pour les notifications.
- Ajouter les logos officiels des moyens de paiement et le logo Cassis Eats dans `mobile/assets/`.
