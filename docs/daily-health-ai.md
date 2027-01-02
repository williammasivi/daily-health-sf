# Daily Health AI — configuration et validation

## Architecture

- Frontend : React/Vite (app/web).
- API : Express/Node sur Render (app/api).
- Données : PostgreSQL via Prisma.
- Fournisseur initial : Cloudflare Workers AI, appelé uniquement depuis le backend.
- Transport : Server-Sent Events (SSE), sans dépendance IA additionnelle.
- Chiffrement de l'historique : AES-256-GCM avec une clé conservée uniquement dans l'environnement backend.

Le fournisseur est isolé dans app/api/src/ai/ai-provider.js. Un autre fournisseur peut être ajouté sans modifier le stockage des conversations ni l'interface.

## Variables d'environnement backend

Configurer ces variables dans l'environnement du service API, jamais dans Vite ni dans le dépôt :

| Variable | Rôle |
| --- | --- |
| AI_PROVIDER | Fournisseur actif ; valeur initiale cloudflare. |
| CLOUDFLARE_ACCOUNT_ID | Identifiant du compte Cloudflare. |
| CLOUDFLARE_API_TOKEN | Jeton Workers AI avec les permissions API nécessaires. |
| AI_MODEL | Identifiant du modèle ; défaut @cf/zai-org/glm-4.7-flash. |
| AI_ENCRYPTION_KEY | Clé aléatoire de 32 octets encodée en 64 caractères hexadécimaux. |
| AI_DAILY_USER_LIMIT | Nombre maximal de requêtes IA par utilisateur et par jour UTC ; défaut 20. |
| AI_CONSENT_VERSION | Version du texte de consentement ; défaut 2027-01-v1. |

Générer la clé de chiffrement dans un terminal de confiance avec :

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Copier la valeur directement dans le gestionnaire de secrets de l'hébergement. Ne pas la committer, ne pas la transmettre dans le chat et ne pas la réutiliser entre environnements. La perte de cette clé rend les anciens messages chiffrés illisibles ; la rotation nécessite une procédure dédiée.

## Variable frontend facultative

VITE_BACKEND_URL permet de cibler une API de préproduction depuis un build Vercel Preview. Si elle est absente, le frontend conserve l'URL backend actuellement configurée. Ne pas utiliser le backend de production pour tester une migration ou une nouvelle version de l'API.

## Migration PostgreSQL

La migration 20270101130000_daily_health_ai_foundations ajoute :

- les appartenances aux établissements et les rôles de membre ;
- les conversations et messages chiffrés ;
- les consentements IA révocables ;
- les compteurs d'utilisation par utilisateur ;
- les journaux d'accès sans contenu conversationnel.

Les créateurs des établissements existants sont ajoutés comme propriétaires de leur établissement. Aucun autre utilisateur n'est ajouté automatiquement.

Le démarrage Render existant exécute prisma migrate deploy. La migration ne doit être appliquée qu'après validation sur une base de préproduction et autorisation explicite pour la production.

## Vérifications locales et CI

Depuis app/api :

    npm install --no-audit --no-fund
    npx prisma validate
    npm test

Depuis app/web :

    npm install --no-audit --no-fund
    npm run build

Les tests IA utilisent exclusivement des chaînes fictives et des clés synthétiques. Ils ne nécessitent aucun appel Cloudflare, aucune clé réelle et aucune donnée de patient.

Le workflow GitHub .github/workflows/daily-health-ai-validation.yml exécute la validation Prisma, les tests backend et le build frontend.

## Endpoints ajoutés

Toutes les routes ci-dessous exigent un jeton JWT valide :

- GET /api/ai/facilities — établissements dont l'utilisateur est membre.
- POST /api/ai/facilities/:facilityId/members — ajout d'un membre par un propriétaire ou administrateur autorisé.
- GET /api/ai/consent et POST /api/ai/consent — consulter ou modifier le consentement.
- GET /api/ai/conversations?facilityId=... — historique privé du compte dans l'espace choisi.
- POST /api/ai/conversations — créer une conversation personnelle ou rattachée à un établissement.
- GET /api/ai/conversations/:conversationId/messages — lire les messages du propriétaire.
- POST /api/ai/conversations/:conversationId/messages — envoyer un message et recevoir un flux SSE.
- DELETE /api/ai/conversations/:conversationId — supprimer sa conversation.

Les conversations sont propres à l'utilisateur. L'appartenance à l'établissement est vérifiée côté serveur à chaque accès. Le rôle VIEWER est en lecture seule.

## Confidentialité et limites

- Les messages stockés dans PostgreSQL sont chiffrés avec AES-256-GCM.
- Les journaux ne contiennent ni question ni réponse.
- Les messages contenant des identifiants courants détectés sont bloqués avant l'appel au modèle.
- La détection automatique d'identifiants ne peut pas garantir de reconnaître chaque nom, adresse ou donnée sensible. L'utilisateur doit toujours anonymiser manuellement les messages.
- Un consentement explicite est exigé avant l'envoi d'un message non urgent à Cloudflare. Il peut être retiré.
- Une confirmation d'anonymisation est également demandée pour chaque message non urgent ; les demandes urgentes sont traitées localement sans fournisseur IA.
- Les situations détectées comme urgentes sont orientées localement sans appel au modèle.
- Le système ne diagnostique pas, ne prescrit pas et ne propose pas de posologie.
- Le mode Brouillon d'équipe est réservé à un espace d'établissement ; il commence par une mention NON VALIDÉ et ne constitue jamais une note clinique approuvée. Les résumés et brouillons doivent être vérifiés et validés par un professionnel habilité avant toute utilisation clinique.

Cloudflare documente une conservation nulle des contenus pour les requêtes d'inférence standard et indique ne pas utiliser ces contenus pour entraîner ses modèles. Des métadonnées opérationnelles peuvent être conservées et les exceptions contractuelles ou les fonctions de stockage choisies par le client restent applicables. L'historique de Daily Health est volontairement stocké dans la base de données de l'application.

## Déploiement — ordre obligatoire

1. Créer un environnement de préproduction séparé avec une base PostgreSQL de test.
2. Ajouter les variables backend de préproduction et générer une clé de chiffrement propre à cet environnement.
3. Déployer la branche de travail sur ce service de préproduction uniquement.
4. Exécuter les migrations et valider les tests, les accès multi-utilisateurs, le consentement, le flux SSE, les quotas et les erreurs fournisseur.
5. Configurer VITE_BACKEND_URL dans Vercel Preview pour pointer vers cette API de préproduction.
6. Tester l'interface mobile et les cas hors connexion.
7. Ne demander l'autorisation de production qu'après ces validations. Ne jamais activer de forfait payant sans accord.

## Quota gratuit Cloudflare

Workers AI annonce une allocation gratuite quotidienne de 10 000 Neurons sur le forfait Workers Free. Le quota se réinitialise quotidiennement en UTC ; les requêtes échouent lorsqu'il est épuisé. La disponibilité gratuite du modèle choisi doit être vérifiée dans le compte Cloudflare au moment de la configuration. Aucun service payant ne doit être activé pour ce module.
