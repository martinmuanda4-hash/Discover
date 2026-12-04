# Discover

Trouver où sortir à Kinshasa selon son budget, sa commune et l'ambiance, sans mauvaise surprise.

Version **0.1** : une PWA (application web installable) **sans dépendances ni étape de build**. Elle se déploie telle quelle sur Vercel et s'ouvre sur téléphone comme une vraie application.

## Ce qui marche déjà

- **Animation d'ouverture** : le pin se dessine, l'étoile apparaît, le nom se révèle (3 s, on peut la passer d'un tap, désactivée si l'appareil demande moins d'animations).
- **Découverte** : recherche, types de lieux, budget par personne, section « Hors Gombe », ambiances.
- **Filtres** : budget (curseur double), 24 communes, type, ambiance, accessibilité, « sans réservation ».
- **Fiche d'un lieu** : badge « Vérifié le… » ou « À confirmer » (règle des 90 jours), budget, réservation, horaires, infos pratiques, WhatsApp, appel, itinéraire.
- **Discover Guide** : conversation qui ne propose que des lieux de la base (voir « Ce qui est simulé »).
- **Carte** (plan schématique), **Favoris** (gardés sur l'appareil), **Profil** (préférences).
- Mode clair et mode sombre automatiques, installable, ouvre hors connexion.

## Lancer en local

```bash
npx serve .            # ou : python3 -m http.server 8000
```

Puis ouvrir l'adresse affichée. Un serveur est nécessaire (le service worker ne marche pas en `file://`).

## Déployer : GitHub puis Vercel

1. Créer un dépôt GitHub vide, puis dans ce dossier :
   ```bash
   git init && git add . && git commit -m "Discover v0.1"
   git branch -M main
   git remote add origin https://github.com/<ton-compte>/discover.git
   git push -u origin main
   ```
2. Sur vercel.com : **Add New → Project → Import** le dépôt. Aucun réglage à changer (Framework : *Other*, pas de commande de build).
3. Chaque `git push` redéploie le site ; chaque Pull Request reçoit un aperçu.

## Structure

```
index.html            page unique + animation d'ouverture (HTML/SVG)
css/styles.css        couleurs (variables en haut), mode sombre, animations
js/data.js            les 4 lieux d'exemple, communes, types, règle des 90 jours
js/icons.js           icônes, logo, vignettes illustrées
js/store.js           favoris et préférences (localStorage)
js/guide.js           Discover Guide (moteur local à règles)
js/app.js             routeur, écrans, filtres, événements
js/splash.js          fin de l'animation d'ouverture
sw.js                 service worker (hors connexion)
manifest.webmanifest  installation sur l'écran d'accueil
icons/                logo SVG et icônes PNG
vercel.json           en-têtes de déploiement
```

## Où modifier quoi

- **Ajouter ou changer un lieu** : `js/data.js`, tableau `D.PLACES`. Renseigner `contact.whatsapp` (format `243XXXXXXXXX`, sans `+`) et `contact.phone` pour activer les boutons. `verifiedAt` (AAAA-MM-JJ) pilote le badge « Vérifié » / « À confirmer ».
- **Couleurs** : variables au début de `css/styles.css` (`--primary`, `--lilac`, `--gold`…).
- **Logo et animation** : le SVG est dans `index.html` (splash) et `js/icons.js` (`D.logoMark`) ; le timing est dans la section « Animation d'ouverture » de `styles.css`.

## Ce qui est simulé (v0)

- **Lieux** : 4 exemples fictifs, noms, prix et vignettes compris. La vraie base arrive ensuite.
- **Discover Guide** : un moteur à règles côté navigateur (budget, commune, ambiance, nombre de personnes). Il ne cite que des lieux de la base. Le branchement d'une vraie IA se fait dans `js/guide.js` : remplacer `D.guide.ask` par un appel à une route serveur (`/api/guide`) qui utilise l'API d'un modèle de langage avec les outils `search_places`, `get_place`, `estimate_budget`.
- **Carte** : plan schématique. À remplacer par MapLibre + OpenStreetMap.
- **Comptes** : pas de connexion pour l'instant ; favoris et préférences restent sur l'appareil.

## Prochaines étapes

1. Base de données PostgreSQL (Supabase) avec la table des lieux, et import CSV.
2. Migration vers Next.js + TypeScript (même découpage, mêmes écrans).
3. Discover Guide branché sur une API IA (AI SDK de Vercel), avec jeu de tests d'évaluation.
4. Authentification par téléphone, vraie carte, admin de saisie des lieux.
