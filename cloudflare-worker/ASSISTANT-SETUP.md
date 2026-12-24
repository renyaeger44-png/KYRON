# KYRON — Assistant IA, fichiers et recherche Web

Le Worker `assistant.js` sert l'assistant conversationnel du site KYRON.

## Architecture

- Interface publique : GitHub Pages.
- API de conversation : Cloudflare Worker `kyron-assistant`.
- Modèle : `@cf/google/gemma-4-26b-a4b-it`, via le binding Workers AI nommé `AI`.
- Les requêtes sont autorisées uniquement depuis `https://renyaeger44-png.github.io`.
- Aucune clé de modèle n'est placée dans le code du navigateur.

## Fichiers acceptés dans le chat

- Images JPG, PNG et WebP : envoyées au modèle pour analyse visuelle.
- PDF : le texte est extrait dans le navigateur (jusqu'à 20 pages par fichier).
- TXT, Markdown, CSV et JSON : leur texte est transmis au modèle.

Limites de l'interface : trois fichiers maximum par message ; image individuelle de 2,5 Mo maximum et total d'images de 3,8 Mo maximum ; PDF et fichiers texte de 5 Mo maximum. Les documents PDF scannés sans couche de texte peuvent ne pas être lisibles par l'extraction actuelle. Les formats DOC/DOCX ne sont pas encore pris en charge.

Les fichiers sont transmis au Worker uniquement au moment de la demande. Le code du site ne crée pas de bibliothèque de fichiers ni de stockage persistant des pièces jointes.

## Recherche Internet

La case « Rechercher sur Internet » demande au Worker d'appeler Cloudflare Web Search via `env.AI.websearch()`, avec le AI Gateway nommé `default`. Les sources renvoyées sont affichées sous la réponse de KYRON.

Activation à vérifier dans Cloudflare :
1. Ouvrir **AI > AI Gateway**.
2. Vérifier que la passerelle `default` est disponible.
3. Ajouter des crédits AI Gateway ou configurer une clé fournisseur prise en charge.
4. Vérifier l'accès à **Web Search API** (bêta ouverte) et le fournisseur Exa.
5. Vérifier que le Worker conserve le binding Workers AI nommé exactement `AI`.

La recherche Web peut entraîner des coûts ou être soumise à des quotas. Vérifier les tarifs et limites Cloudflare avant de charger des crédits. Si la recherche n'est pas activée, le chat textuel et l'analyse des fichiers restent utilisables.

## Déploiement

Après une modification de `assistant.js`, vérifier dans Cloudflare **Workers & Pages > kyron-assistant > Deployments** qu'une nouvelle version a bien été déployée. Le site GitHub Pages et le Worker sont deux déploiements distincts : le déploiement du site ne garantit pas celui du Worker.

## Sécurité et limites

- Le Worker refuse les requêtes provenant d'une autre origine.
- Les pièces jointes sont limitées en taille et en types.
- Ne jamais placer de clé secrète dans `index.html` ou dans un dépôt public.
- KYRON ne doit pas prétendre avoir lu un fichier ou consulté le Web si le service correspondant a échoué.
- Les extraits de recherche ne remplacent pas la lecture des pages sources ; les réponses récentes doivent afficher les liens sources.
