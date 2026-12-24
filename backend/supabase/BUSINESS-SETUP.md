# Mise en service de KYRON BUSINESS

## Ce qui est préparé
- Page indépendante : `business.html`.
- Répertoire public des propositions validées.
- Recherche par mots-clés et filtre par secteur.
- Création de compte et connexion via Supabase Auth.
- Formulaire de proposition réservé aux comptes connectés.
- Toute nouvelle proposition est enregistrée avec le statut `pending`.
- Les visiteurs ne peuvent lire que les propositions approuvées.
- Les utilisateurs ne peuvent ni approuver ni modifier publiquement une proposition.

## Étapes d'activation
1. Dans le projet Supabase déjà choisi pour KYRON, ouvrir **SQL Editor**.
2. Exécuter le contenu de `backend/supabase/business-schema.sql`.
3. Dans les paramètres API du projet Supabase, récupérer l'URL du projet et la clé **publishable** (ou l'ancienne clé anon publique).
4. Dans `business.html`, renseigner `KYRON_BUSINESS_SUPABASE_URL` et `KYRON_BUSINESS_SUPABASE_KEY`.
5. Ne jamais mettre une clé `service_role` ou un secret dans `business.html`.
6. Déployer GitHub Pages, puis tester inscription, connexion et proposition avec un compte test.
7. Dans Supabase Table Editor, examiner les lignes de `business_proposals` et passer `status` à `approved` uniquement après vérification. Les propositions approuvées apparaîtront alors dans le répertoire public.

## Sécurité / périmètre
- Cette rubrique est distincte de KYRON ORIGINALS.
- Elle ne crée aucun compte auteur et ne publie aucune œuvre littéraire.
- Le formulaire n'envoie rien tant que Supabase n'est pas configuré.
- Les propositions en attente ne sont pas visibles publiquement.
- Prévoir une politique de modération, de lutte contre le spam et une procédure de signalement avant une ouverture à grande échelle.
- Les coordonnées de contact publiées seront visibles publiquement lorsqu'une proposition est approuvée : vérifier le consentement de l'entrepreneur avant validation.
