# OPALIS — plateforme premium de commerce numérique

Ebooks, formations vidéo, documents et prestations. Paiement Mobile Money **SaaSPay**, livraison par **codes uniques**, **lecteurs sécurisés** (PDF et vidéo), espace client et **back-office complet**.

Identité : **violet `#6428C8` / `#351269` / `#F4F0FC`, blanc `#FFFFFF`, noir `#111111`** — aucune autre couleur. Les photos sont traitées en duotone violet pour respecter la palette.

## Démarrage en 1 minute (mode démo)

```bash
npm install
npm run dev          # http://localhost:3000
```

Sans aucune variable d’environnement, le site tourne en **mode démo** : données en mémoire, passerelle de paiement simulée (événements signés HMAC traités comme de vrais webhooks), e-mails journalisés sans envoi.

| Compte | E-mail | Mot de passe |
|---|---|---|
| Client | `client@opalis.demo` | `Client2026!` |
| Super-admin | `admin@opalis.demo` | `Admin2026!` |

## Nouveautés (décembre 2026)

- **Accueil « place de marché »** : recherche, nouveautés, produits à la une, boutiques à découvrir, pages Facebook à suivre, section « Vendre sur OPALIS ».
- **Page Facebook des vendeurs** (`/vendeur/facebook`) : le vendeur colle l’adresse de sa page (jamais d’identifiants Facebook), son fil s’affiche sur sa boutique, et il peut la **booster** sur l’accueil (même forfaits et paiement que les boosts produits).
- **Messagerie clients ↔ vendeurs** : bouton « Contacter le vendeur » sur les fiches produits et les boutiques, `/compte/messages` côté client, `/vendeur/messages` côté vendeur, actualisation automatique, notifications et e-mail.
- **Assistant IA** (`/admin/ia`) : capte les erreurs des visiteurs et du serveur, teste les pages chaque jour (et toutes les 6 h quand un admin navigue), corrige seul ce qui est sans risque (images disparues, boosts expirés, liens Facebook invalides), explique le reste avec le correctif proposé, suggère des améliorations, et prévient l’administrateur (tableau de bord + e-mail).

**Mise à jour** : exécutez `supabase/migrations/009_messages_facebook_monitor.sql` dans le SQL Editor (ou `npm run db:migrate`), puis ajoutez dans Vercel `CRON_SECRET` et, pour l’analyse IA, `ANTHROPIC_API_KEY`.
Si vous utilisez un rôle applicatif dédié (`opalis_app`), donnez-lui les droits sur les 4 nouvelles tables : `grant select, insert, update, delete on conversations, conversation_messages, site_issues, monitor_runs to opalis_app;`

## Stack

Next.js 15 (App Router) · React 19 · TypeScript 5 · Tailwind CSS 3 · Framer Motion · Supabase (PostgreSQL + Storage privé) · SaaSPay · Resend · Vitest.

## Pages

**Site public** : Accueil (14 sections) · Boutique (recherche, filtres, tri, pagination) · Détail produit (galerie, aperçu, avis vérifiés, FAQ, similaires) · Formations · Services (tarifs, processus, devis) · Panier · Checkout · Confirmation · Déblocage · Contact · À propos · Pages légales (CGV, confidentialité, cookies, remboursement) · Connexion/Inscription · 404.

**Espace client** (`/compte`) : tableau de bord · profil · bibliothèque · formations · commandes (codes, relance de paiement) · factures imprimables · notifications · support (tickets) · paramètres.

**Lecteurs** : `/lecteur/ebook/[id]` (pdf.js, navigation, zoom, plein écran, progression, filigrane nominatif, pas de téléchargement) · `/lecteur/video/[id]` (chapitres, vitesse, raccourcis, reprise automatique, progression).

**Back-office** (`/admin`, 20 pages) : dashboard · produits · ajouter · modifier · catégories · commandes · paiements · clients · codes d’accès · ebooks · vidéos · services · promotions · coupons · affiliations · statistiques · support · e-mails · paramètres (dont FAQ et témoignages) · administrateurs.

## Sécurité du paiement et de la livraison

1. Le navigateur n’envoie que des identifiants : **prix, promotions et coupons sont recalculés côté serveur**.
2. Une session SaaSPay hébergée est ouverte (`POST /checkout-sessions/`), une session ouverte récente est réutilisée (anti-double paiement).
3. **Le retour navigateur ne valide jamais un paiement** : la page de confirmation interroge l’API SaaSPay ; le webhook est vérifié (HMAC-SHA256 sur `{timestamp}.{corps}`, tolérance 5 min) **puis la transaction est relue** via `GET /payments/{id}/verify/`.
4. Commande payée seulement si statut, **montant, devise et référence** concordent ; transitions atomiques et idempotentes (un webhook rejoué ne relivre rien, un doublon est signalé pour remboursement).
5. Livraison : un **code unique `OPL-XXXX-XXXX`** par produit (usage unique, révocable), accès immédiat si le client est connecté, e-mail automatique.
6. Fichiers dans un **bucket Supabase privé**, servis après contrôle des droits via **URL signée de 2 minutes**. RLS activée sur toutes les tables, aucune politique publique.

## Mise en production

1. **Supabase** : créez un projet, exécutez `supabase/migrations/001_schema.sql` dans le SQL Editor (ou `DATABASE_URL=… npm run db:migrate`). Le bucket privé `private-content` est créé par la migration.
   Données : `npm run db:seed -- --catalog` (catalogue seul) ou `npm run db:seed` (avec comptes et commandes de démo).
2. **Variables** (voir `.env.example`) : `SITE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SASPAY_*`, `RESEND_API_KEY`, `EMAIL_FROM`.
   L’administrateur initial est créé à la première connexion avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. **SaaSPay** : clé API (portée PAYIN), webhook `https://VOTRE-DOMAINE/api/webhooks/saspay` (événements `transaction.success`, `transaction.failed`). Sandbox (`sk_test_…`) puis `SASPAY_ENVIRONMENT=live` (`sk_live_…`).
4. **Vercel** : importez le dépôt, ajoutez les variables, déployez. `PAYMENT_TEST_MODE=off` ferme le paiement simulé en production.
5. Remplacez les fichiers de démonstration : Administration → Ebooks / Vidéos → « Fichier » (envoi direct vers le bucket privé, gros fichiers acceptés).

## Personnalisation

- Nom, coordonnées, bandeau d’annonce, réseaux : Administration → Paramètres.
- Couleurs : `tailwind.config.ts` · Logo : `src/components/ui/Basics.tsx` (`Logo`) et `public/favicon.svg`.
- Couvertures : 16 compositions SVG (`cover_variant` 0–15), ou modifiez `src/components/illustrations/ProductCover.tsx`.
- Photos : `src/lib/photos.ts` (Unsplash, crédits sur la page À propos).

## Scripts

`npm run dev` · `npm run build` · `npm start` · `npm test` (25 tests : prix, coupons, signatures, codes, sessions, parcours d’achat complet) · `npm run typecheck` · `npm run db:migrate` · `npm run db:seed`.

## Arborescence

```
src/app/(site)/      site public          src/app/compte/      espace client
src/app/lecteur/     lecteurs sécurisés   src/app/admin/       back-office (20 pages)
src/app/api/         API (checkout, paiement, webhook, contenu protégé, formulaires…)
src/lib/             store (mémoire | Supabase), auth, pricing, orders, payments, access, storage, emails
src/components/      ui, layout, illustrations, product, cart, account, admin, readers
supabase/migrations  schéma SQL + RLS + bucket privé
tests/               Vitest
```

> Pages légales : modèles à faire valider par un juriste. SaaSPay : intégration conforme à la documentation officielle (docs.saspay.me) consultée le 05/12/2026 et à l’intégration déjà en production sur vos projets précédents ; testez en sandbox avant la mise en ligne.
