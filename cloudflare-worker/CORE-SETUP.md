# KYRON CORE — Passerelle centrale

Ce service est indépendant du Worker d'assistant IA et du Worker de traduction.

## Routes initiales

- GET /health : vérifie que le service répond.
- GET /v1/capabilities : indique les modules disponibles et ceux qui restent à connecter.

## Déploiement

Cette configuration utilise le fichier `wrangler-core.jsonc` et le point d'entrée `kyron-core.js`.

Depuis le dossier `cloudflare-worker`, le déploiement se fait avec :

```sh
npx wrangler deploy --config wrangler-core.jsonc
```

Le Worker doit être déployé dans le compte Cloudflare du propriétaire. Le code présent dans GitHub ne signifie pas que le service est déjà en ligne.

## Sécurité et limites

- L'origine du site GitHub Pages est autorisée pour les appels navigateur.
- Les réponses ne sont pas mises en cache.
- Aucune clé API n'est stockée dans le dépôt.
- Les routes de recherche ne sont pas activées dans cette première étape.
- Les contrôles d'accès administrateur, les quotas et la limitation de débit devront être ajoutés avant d'exposer des fonctions sensibles.

## Étapes suivantes

1. Déployer KYRON CORE et vérifier /health.
2. Connecter le site à la passerelle.
3. Ajouter les fournisseurs de recherche côté serveur.
4. Ajouter le cache et les protections contre les abus.
