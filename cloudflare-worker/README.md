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
