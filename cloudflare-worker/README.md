# KYRON — Service de traduction

Le fichier `index.js` est un proxy Cloudflare Worker. Il garde la clé DeepL côté serveur : elle ne doit jamais être ajoutée dans `index.html`.

## Préparation

1. Créer un compte DeepL API et choisir une formule disponible. DeepL propose une offre développeur d’essai gratuite avec un quota limité; les anciennes souscriptions API Free peuvent avoir une limite mensuelle distincte.
2. Dans le compte DeepL, récupérer la clé API.
3. Créer un compte Cloudflare si nécessaire.
4. Dans Cloudflare, ouvrir **Workers & Pages**, créer un Worker, puis coller le contenu de ce fichier.
5. Dans **Settings > Variables and Secrets**, ajouter une variable de type **Secret** :
   - Nom : `DEEPL_API_KEY`
   - Valeur : la clé API DeepL
6. Ajouter une variable texte si le forfait l’exige :
   - Nom : `DEEPL_API_URL`
   - Valeur pour l’API Developer : `https://api.deepl.com`
   - Pour une ancienne souscription API Free : `https://api-free.deepl.com`
7. Déployer le Worker et copier son URL publique.

## Important

- Ne jamais publier la clé DeepL dans le dépôt GitHub ou dans le code du navigateur.
- Le Worker n'accepte que l'origine GitHub Pages de KYRON.
- Le Worker limite les textes à 4 500 caractères par requête.
- Une URL de Worker doit être reliée à KYRON dans `index.html` après le déploiement.

## Déploiement automatique — assistant KYRON

La configuration `wrangler.toml` définit `assistant.js` comme point d'entrée du Worker assistant et active le binding Workers AI nommé `AI`.

Pour le projet **Workers Builds** relié au dépôt GitHub :

- Branche de production : `main`
- Répertoire racine : `cloudflare-worker`
- Commande de construction : laisser vide
- Commande de déploiement : `npx wrangler deploy`

Un commit sur `main` déclenche la première compilation puis le déploiement automatique. Le service de traduction `index.js` est distinct et ne fait pas partie de ce déploiement assistant.

