# DAILY-HEALTH-BACKEND

[![Open Source? Yes!](https://badgen.net/badge/Open%20Source%20%3F/Yes%21/blue?icon=github)](https://github.com/Naereen/badges/)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://GitHub.com/kaliacad/wikidataqueriIA/graphs/commit-activity)
[![GitHub forks](https://badgen.net/github/forks/Naereen/Strapdown.js/)](https://GitHub.com/kaliacad/wikidataqueriIA/network/)
[![GitHub issues](https://badgen.net/github/issues/Naereen/Strapdown.js/)](https://GitHub.com/kaliacad/wikidataqueriIA/issues/)
[![GitHub commits](https://badgen.net/github/commits/Naereen/Strapdown.js)](https://GitHub.com/kaliacad/wikidataqueriIA/commit/)

## screen shot -> this line will be removed

## ABOUT THIS PROJECT -> of the project

## FEATURES -> which the project does


## PREREQUISITES -> to start this project in your local machine

- Node.js and npm installed


## INSTALLATION -> Installation

1. Clone the repository:

   ```sh
   git clone https://github.com/kaliacad/wikidataqueriIA.git
   cd wikidataqueriIA
   ```

2. Install dependencies:
   ```sh
   npm install
   ```

## USAGE

1. Start the development server:

   ```sh
   npm run dev
   ```

2. Open your browser and navigate to `http://localhost:5173`.

## FOLDER STRUCTURE -> explain everythint how did you structure the code -> to be beginner friendly when someone what to contribute to this project

- `public/` - Static assets
- `src/` - Source code for the React front-end
- `index.html` - Main HTML file
- `package.json` - Project metadata and dependencies
- `vite.config.js` - Vite configuration

## CONTRIBUTING

Contributions are welcome! Please open an issue or submit a pull request.

### 👉 Explore and Interact

Have fun with the project!

###  ⚠ Disclaimer

We are deeply committed to fostering genuine open-source contributions. Consequently, we maintain a strict policy against the use of plagiarized source code. Any Pull Requests (PRs) that do not adhere to our Terms and Conditions will be identified as spam and subsequently closed by our maintainers.

Please be aware that we do not accept responsibility for any potential damages resulting from the scripts or programs included in this repository. These projects are publicly curated and do not undergo stringent malware or virus checks. Therefore, neither the maintainers nor the owner of this repository can be held accountable for any issues arising from running any of the programs or applications found within this repository.

### Hurray! Now you are a part of the open-source community 🚀🚀🚀

<a href="https://github.com/kaliacad/wikidataqueriIA/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=kaliacad/wikidataqueriIA" />
</a>



## License

Copyright 2024 William Masivi, sofia and Contributors.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.


## Connexion sans mot de passe par e-mail

La connexion par code utilise Resend pour envoyer un code à usage unique. Après vérification, un compte est créé automatiquement si l'adresse n'existe pas encore.

Variables à configurer sur l'hébergement de l'API (Render) :
- `RESEND_API_KEY` : clé API privée Resend.
- `EMAIL_FROM` : expéditeur vérifié dans Resend, par exemple `Daily Health <connexion@votre-domaine.com>`.
- `JWT_SECRET` : secret aléatoire d'au moins 32 caractères.
- `DATABASE_URL` : URL PostgreSQL.

Avant d'activer la fonctionnalité :
1. Vérifier un domaine d'envoi dans Resend et créer une clé API.
2. Ajouter ces variables dans le service backend Render (ne jamais les placer dans le frontend ou GitHub).
3. Exécuter `npx prisma migrate deploy` dans `app/api` pour créer la table des codes.
4. Redéployer l'API et vérifier `/health`, puis tester l'envoi et la vérification d'un code.

Les codes expirent après 10 minutes, sont limités à cinq essais et ne sont stockés qu'en empreinte HMAC.


### Test initial sans domaine

Pour un premier essai, créez un compte Resend puis une clé API avec la permission **Sending access**. Sur le service backend, définissez temporairement :
- `EMAIL_FROM=Daily Health <onboarding@resend.dev>`
- `RESEND_API_KEY` : la clé privée créée dans Resend.

Important : l'expéditeur `onboarding@resend.dev` est réservé aux tests et Resend limite les destinataires à l'adresse e-mail du propriétaire du compte Resend. Ce mode ne permet donc pas encore aux autres utilisateurs de recevoir leurs codes. Pour ouvrir la connexion à tous, ajoutez et vérifiez un domaine que vous contrôlez dans Resend, puis remplacez `EMAIL_FROM` par une adresse de ce domaine. Ne partagez jamais la clé API dans GitHub ou dans une conversation.
