# Activer la connexion Google de Daily Health

La connexion Google utilise Google Identity Services. Le même identifiant OAuth de type **Application Web** doit être configuré côté navigateur et côté API.

## 1. Créer l'identifiant Google

1. Ouvrir https://console.cloud.google.com/
2. Sélectionner ou créer un projet Google Cloud.
3. Dans **Google Auth Platform**, configurer l'écran de consentement (nom de l'application : Daily Health, adresse de support et coordonnées du développeur).
4. Choisir le type d'audience adapté. En phase de test, ajouter les adresses des testeurs.
5. Dans **Clients**, créer un client OAuth de type **Application Web**.
6. Ajouter les origines JavaScript autorisées :
   - `https://daily-health-williammasivis-projects.vercel.app`
   - `https://daily-health-git-daily-health-ecosystem-williammasivis-projects.vercel.app`
   - `http://localhost:5173` pour le développement local.
7. Copier l'identifiant client qui se termine par `.apps.googleusercontent.com`.

Le flux Google Identity Services utilisé ici renvoie un jeton d'identité directement au navigateur : aucune URI de redirection OAuth n'est requise pour ce bouton.

## 2. Configurer Vercel (frontend)

Dans le projet Vercel **daily-health**, ouvrir Settings → Environment Variables et ajouter :

- Nom : `VITE_GOOGLE_CLIENT_ID`
- Valeur : l'identifiant client Google Web créé à l'étape 1.
- Environnements : Preview et Production (Development si nécessaire).

Redéployer le frontend après l'ajout.

## 3. Configurer le serveur API

Sur l'hébergeur du backend, ajouter exactement le même identifiant :

- `GOOGLE_CLIENT_ID` = identifiant client Google Web.
- Vérifier aussi `JWT_SECRET` (secret aléatoire d'au moins 32 caractères), `DATABASE_URL` et `FRONTEND_URL`.

Redémarrer ou redéployer l'API.

## 4. Vérifier

- Ouvrir les pages /login et /register.
- Le bouton Google officiel doit apparaître.
- Tester avec un compte Google vérifié.
- Vérifier qu'un compte est créé au premier accès et que les accès suivants retrouvent le même compte.

Ne jamais mettre un secret privé Google dans le frontend. Seul l'identifiant client public `VITE_GOOGLE_CLIENT_ID` est exposé au navigateur. L'API vérifie la signature du jeton Google, son audience, sa date d'expiration, l'adresse vérifiée et le nonce avant d'émettre le jeton Daily Health.

## Limite actuelle

La fonctionnalité nécessite que les deux variables `VITE_GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_ID` soient renseignées sur les hébergeurs concernés. Le code ne peut pas activer Google OAuth tant que l'identifiant client n'a pas été créé dans Google Cloud.
