# KYRON — Préparation de l'assistant IA

Ce dossier ajoute un service IA séparé. Il ne modifie pas le site principal ni le service de traduction existant.

## Ce que fait le Worker

- Reçoit les messages de l'interface KYRON depuis le domaine GitHub Pages autorisé.
- Appelle Cloudflare Workers AI côté serveur avec le modèle `@cf/google/gemma-4-26b-a4b-it`.
- Ne demande aucune clé API de modèle à mettre dans le navigateur.
- Limite la taille des messages et conserve seulement les 10 derniers échanges envoyés.
- N'enregistre pas volontairement les conversations.

## Activation nécessaire

Le code est préparé, mais le service n'est pas encore en ligne. Il faut l'activer dans le compte Cloudflare :

1. Ouvrir Cloudflare, puis **Workers & Pages**.
2. Créer un nouveau Worker nommé par exemple `kyron-assistant`.
3. Remplacer le code initial par le contenu de `assistant.js` de ce dossier.
4. Dans **Settings > Bindings**, ajouter un binding **Workers AI** avec le nom exact `AI`.
5. Enregistrer puis déployer le Worker.
6. Copier l'adresse HTTPS du Worker.

L'activation de Workers AI peut entraîner une consommation facturée ou soumise aux quotas du compte Cloudflare. Vérifie les tarifs et limites affichés dans ton compte avant de l'utiliser.

## Connexion au site

L'interface de discussion n'est pas encore reliée : il faudra ajouter l'adresse du Worker au site après son déploiement. Ne publie aucune clé secrète dans GitHub ou dans le code HTML.

## Limites actuelles

- Le Worker accepte uniquement les requêtes venant de `https://renyaeger44-png.github.io`.
- Il ne fait pas de recherche Web autonome.
- Il ne peut pas lire les comptes ou fichiers de l'utilisateur.
- Le modèle et les limites peuvent évoluer selon la disponibilité Cloudflare.
