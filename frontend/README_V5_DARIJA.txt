HOUSSNI ONE V5 — SUPABASE AUTH
================================
Cette version connecte les écrans d'inscription et de connexion de V3 à votre projet Supabase.

Project URL et Publishable key sont configurés dans app.js. La publishable key est conçue pour être publique dans le navigateur; la sécurité dépend de RLS et des policies de la base.

À faire:
1. Décompressez le ZIP dans un nouveau dossier.
2. Ouvrez index.html via un hébergement HTTPS (GitHub Pages) ou un serveur local compatible.
3. Dans Supabase > Authentication > URL Configuration, ajoutez l'URL de votre site dans Site URL et Redirect URLs.
4. Testez l'inscription avec un e-mail auquel vous avez accès.
5. Confirmez l'e-mail si Supabase le demande, puis connectez-vous.

Important:
- N'ajoutez jamais service_role/secret key ou Database Password dans app.js.
- Le menu Admin apparaît uniquement si profiles.role vaut admin.
- L'interface de gestion des serveurs n'est pas encore branchée. La Edge Function doit être déployée avant de stocker des identifiants de serveurs.
- Utilisez uniquement des flux/contenus que vous êtes autorisé à distribuer.
