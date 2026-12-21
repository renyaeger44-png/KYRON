# KYRON ORIGINALS — connexion sécurisée

Le fichier `schema.sql` prépare la base de données Supabase pour :
- les profils auteur et administrateur ;
- les œuvres en attente, acceptées ou refusées ;
- la lecture publique des seules œuvres acceptées ;
- la nomination et la révocation des administrateurs par le propriétaire unique.

## État actuel

Cette base SQL est une fondation préparée dans le dépôt GitHub. Elle n'est pas encore active : aucun projet Supabase n'est connecté et aucune donnée n'est envoyée depuis le site.

## Mise en service — à faire lorsque le projet Supabase sera créé

1. Créer un projet Supabase.
2. Ouvrir **SQL Editor** et exécuter le contenu de `schema.sql`.
3. Créer le compte du propriétaire KYRON avec l'authentification Supabase.
4. Récupérer l'UUID de ce compte dans **Authentication → Users**.
5. Décommenter la dernière commande SQL du fichier, remplacer le texte d'exemple par cet UUID, puis l'exécuter une seule fois.
6. Conserver les clés secrètes uniquement côté serveur. La clé `service_role` ne doit jamais être placée dans le site GitHub Pages.

## Règle de propriété

Le compte défini dans `private.app_settings` est l'unique propriétaire. Lui seul peut appeler les fonctions `grant_kyron_admin` et `revoke_kyron_admin`. Un administrateur ordinaire ne peut pas se promouvoir ni modifier le propriétaire.

## À terminer avant une vraie ouverture publique

- connecter le formulaire de KYRON ORIGINALS à Supabase ;
- ajouter l'authentification et les espaces auteur / administration ;
- mettre en place l'invitation sécurisée des administrateurs (côté serveur) ;
- ajouter les contrôles de fichiers, les limites de taille et les règles de stockage ;
- tester les permissions avec des comptes distincts avant publication.

Ne jamais demander à l'utilisateur de partager un mot de passe ou une clé secrète dans la conversation.
