# Mon Carnet

Une appli mobile pour ouvrir son compte élève PRONOTE le matin et voir tout de suite
**son prochain cours, la salle et les devoirs à rendre**.

« Mon Carnet » est un nom provisoire. L'appli n'est **pas officielle** : elle n'est ni éditée
ni approuvée par Index Éducation, l'éditeur de PRONOTE.

- Faite avec **React Native**, **TypeScript** et **Expo** (SDK 58).
- Pensée d'abord pour **Android** ; le même code fonctionne sur iPhone.
- Un **mode démo** permet de tout essayer sans compte.

---

## 1. Lancer l'appli (PC Windows + téléphone Android)

### Ce qu'il faut installer, une seule fois

1. **Node.js** sur le PC (version 22.13 ou plus, ou 24.3 ou plus) : <https://nodejs.org> → bouton « LTS ».
   Pour vérifier : ouvre un terminal et tape `node -v`.
2. **Expo Go** sur le téléphone, depuis le Play Store. C'est l'appli qui affichera Mon Carnet
   pendant le développement.

### Démarrer

1. Décompresse le fichier ZIP, par exemple dans `Documents\mon-carnet`.
2. Ouvre le dossier `mon-carnet` dans l'Explorateur, clique dans la barre d'adresse, tape `cmd`
   puis Entrée. Une fenêtre noire (l'« invite de commandes ») s'ouvre dans le bon dossier.
3. Tape ces deux commandes, l'une après l'autre :

   ```
   npm install
   npx expo start
   ```

   - `npm install` télécharge ce dont l'appli a besoin (une à trois minutes, seulement la première fois).
   - `npx expo start` démarre l'appli et affiche un **QR code** dans la fenêtre.

4. Sur le téléphone, connecté au **même Wi-Fi** que le PC : ouvre **Expo Go**, touche
   « Scan QR code » et vise le QR code. Mon Carnet s'ouvre.
5. Sur l'écran d'accueil, touche **« Essayer la démo »**.

Pour arrêter : dans la fenêtre noire, appuie sur `Ctrl` + `C`.

### Si ça ne marche pas

| Problème | Solution |
| --- | --- |
| Le téléphone tourne en rond et n'ouvre rien | Le PC et le téléphone ne se « voient » pas sur le Wi-Fi. Arrête (`Ctrl` + `C`) et relance avec `npx expo start --tunnel` (accepte l'installation proposée). |
| Windows demande d'autoriser « Node.js » | Autorise-le sur les réseaux privés. |
| Expo Go dit que le projet n'est pas compatible | Le projet utilise Expo SDK 58. Mets Expo Go à jour dans le Play Store ; si ça ne suffit pas, ouvre <https://expo.dev/go> sur le téléphone, choisis « SDK 58 » et installe cette version. |
| PowerShell affiche une erreur sur « l'exécution de scripts » | Utilise l'invite de commandes (`cmd`) comme indiqué plus haut, pas PowerShell. |
| Tu n'as pas ton téléphone sous la main | Après `npx expo start`, appuie sur la touche `w` : la démo s'ouvre dans le navigateur du PC. (La connexion à PRONOTE, elle, ne fonctionne que sur téléphone.) |

### Sans PC : un fichier APK construit par GitHub

Le projet contient une recette GitHub Actions (`.github/workflows/apk.yml`). Dès que le code est envoyé sur un
dépôt GitHub (branche `main` ou `mon-carnet`), GitHub compile l'appli et publie le fichier **`mon-carnet.apk`**
dans l'onglet **Releases** du dépôt. Compte une vingtaine de minutes.

- L'APK fonctionne sur Android 7.0 ou plus récent (téléphones ARM 32 et 64 bits).
- Pour l'installer : ouvre le fichier sur le téléphone et accepte « Installer des applis inconnues » pour l'appli
  qui l'ouvre (navigateur ou Fichiers). Play Protect peut demander une confirmation : c'est normal pour une appli
  qui ne vient pas du Play Store.
- Elle est signée avec la clé de test fournie par le modèle Expo. C'est suffisant pour essayer ; pour publier
  l'appli, il faudra ta propre clé de signature (voir <https://docs.expo.dev/build/introduction/>).

---

## 2. Ce que fait l'appli

Quatre onglets, avec la barre de navigation en bas :

- **Aujourd'hui** : le prochain cours en grand (matière, heure, salle), la suite de la journée,
  les devoirs pour le prochain jour de classe et la dernière note. Si la journée est finie,
  l'appli montre le premier cours du prochain jour de classe.
- **Emploi du temps** : vue « Jour » (glisse le doigt à gauche ou à droite pour changer de jour)
  ou vue « Semaine ». Le bouton « Aujourd'hui », ou un nouvel appui sur l'onglet, ramène à aujourd'hui.
  Un cours annulé reste visible, barré, avec la mention « Annulé ». Une salle modifiée est surlignée en jaune.
- **Devoirs** : rangés par date ou par matière. Touche un devoir pour lire la consigne complète.
  La case « Fait » est retenue **sur le téléphone** (rien n'est envoyé à PRONOTE).
- **Notes** : matière, titre, date, note et barème d'origine (15,5 sur 20, 8 sur 10…).
  On peut changer de période. Les moyennes affichées sont celles que PRONOTE fournit ;
  l'appli n'en calcule aucune.

L'appli suit le mode clair ou sombre du téléphone, et la taille de police choisie dans ses réglages.

### Le mode démo

Le bandeau jaune « Mode démo : données fictives » reste affiché en haut de chaque onglet.
La démo contient une semaine de cours avec un changement de salle (lundi et jeudi), un cours annulé
(mardi et vendredi), des notes sur des barèmes différents et des devoirs à cocher.

Dans **Compte** (le bouton rond en haut à droite), la démo propose des réglages pour tester :

- **Perte de connexion** : les mises à jour échouent, l'appli garde les dernières données et l'indique ;
- **Aucun devoir pour demain** ;
- **Moment simulé** : lundi 7h35, pendant un cours, un dernier cours annulé, journée terminée, samedi sans cours.

---

## 3. Se connecter à son vrai compte PRONOTE

Tout se configure dans l'appli : **ne donne tes identifiants à personne**, et ne les écris dans aucun fichier.

Écran d'accueil → « Se connecter à PRONOTE » → deux possibilités.

### A. Avec un QR code (le plus simple, avec ou sans ENT)

1. Sur un ordinateur, ouvre PRONOTE comme d'habitude (en passant par ton ENT si besoin).
2. En haut de la page, à côté de ton nom, clique sur le bouton **QR code**.
3. Choisis un **code à 4 chiffres** et valide : un QR code s'affiche (il reste valable quelques minutes).
4. Dans Mon Carnet : « Scanner le QR code », vise l'écran, puis tape le code à 4 chiffres.

C'est la méthode prévue par PRONOTE pour configurer une application mobile.

### B. Avec l'adresse de l'établissement

1. Tape l'adresse du PRONOTE de ton établissement
   (par exemple `https://0123456a.index-education.net/pronote/`). Cette adresse est publique.
2. L'appli vérifie l'adresse et te dit si ton établissement passe par un **ENT**.
3. La **page de connexion officielle** s'ouvre : celle de ton ENT (EduConnect, ENT de ta région…)
   ou celle de PRONOTE. Tu t'y connectes comme d'habitude. Le nom du site est affiché en haut : vérifie-le.
4. Une fois connecté, PRONOTE remet un jeton à l'appli, et les onglets s'ouvrent.

Si ton compte est protégé par un **code PIN** PRONOTE, l'appli te le demande une fois, lors de la première connexion.

### Ce que l'appli garde sur le téléphone

| Quoi | Où | Effacé à la déconnexion |
| --- | --- | --- |
| Le **jeton de connexion** donné par PRONOTE (jamais le mot de passe) | Stockage **sécurisé** du téléphone (Keystore Android / Trousseau iOS) | Oui |
| Les dernières données reçues (pour l'affichage hors connexion) | Stockage ordinaire de l'appli | Oui |
| Les coches « Fait » | Stockage ordinaire de l'appli | Oui |

**Compte → Se déconnecter** efface tout cela.

### Peut-on essayer la vraie connexion sans son compte ?

En partie seulement. Avec le PRONOTE de démonstration public d'Index Éducation
(`https://demo.index-education.net/pronote/`), l'appli reconnaît le serveur, ouvre sa page de connexion officielle
et reçoit un jeton. Mais ce serveur ne conserve pas les jetons (c'est écrit dans la documentation de Pawnote, et
l'essai le confirme) : il refuse ensuite de relier l'appli. La connexion complète se teste donc avec un vrai compte
élève. Pour découvrir l'appli sans compte, utilise « Essayer la démo ».

---

## 4. Connexion à PRONOTE : ce qui a été vérifié

PRONOTE n'a pas d'interface publique officielle pour les applications d'élèves. Les applis comme
celle-ci utilisent une bibliothèque libre qui parle à PRONOTE comme le fait son application mobile.

**Bibliothèque utilisée : [`@blockshub/pawnote-lts`](https://github.com/BlocksHub/Pawnote-LTS) 1.6.4** (septembre 2026).
C'est la version maintenue de « Pawnote », dont le dépôt d'origine est archivé. Elle est entretenue par
l'équipe de [Papillon](https://github.com/PapillonApp/Papillon), qui l'utilise dans son appli (version 8.6.2,
novembre 2026, sur Expo SDK 58). Elle est écrite en JavaScript pur : elle fonctionne donc dans **Expo Go**,
sans compilation native.

| Type de connexion | Pris en charge | Comment |
| --- | --- | --- |
| QR code PRONOTE + code à 4 chiffres | Oui | Fonction `loginQrCode` de la bibliothèque. Marche avec ou sans ENT. |
| Jeton enregistré (reconnexion automatique) | Oui | Fonction `loginToken`. PRONOTE donne un nouveau jeton à chaque connexion. |
| ENT / CAS (EduConnect, ENT régionaux…) | Oui, par la page officielle | La bibliothèque ne gère aucun ENT elle-même. L'appli ouvre la page de connexion mobile de PRONOTE, qui redirige vers l'ENT ; PRONOTE remet ensuite un jeton. C'est le parcours utilisé par Papillon. |
| Identifiant + mot de passe PRONOTE (sans ENT) | Oui, par la page officielle | Même parcours : le mot de passe est tapé sur la page de PRONOTE, pas dans l'appli. (La bibliothèque sait aussi le faire directement avec `loginCredentials` ; ce n'est volontairement pas utilisé.) |
| Double authentification PRONOTE (code PIN, appareil connu) | Oui | Fonctions `securitySource` et `securitySave`. |
| Compte parent ou professeur | Non | L'appli ne gère que l'Espace Élèves. |

Sources consultées (décembre 2026) :

- Pawnote-LTS, code et historique : <https://github.com/BlocksHub/Pawnote-LTS> — paquet npm : <https://www.npmjs.com/package/@blockshub/pawnote-lts>
- Papillon, code de la connexion PRONOTE (QR code, page de connexion, double authentification) : <https://github.com/PapillonApp/Papillon>
- Pawnote d'origine (archivé) : <https://www.npmjs.com/package/pawnote> — sa documentation (types de connexion, ENT, serveurs de démonstration) : <https://main--docs-literate-ink.netlify.app/pawnote>
- pronotepy, bibliothèque Python équivalente, et sa description du protocole : <https://github.com/bain3/pronotepy> — <https://pronotepy.readthedocs.io/en/latest/quickstart.html>
- Index Éducation, configuration de l'application mobile par QR code : <https://docs.index-education.com/docs_en/en-pronote-support-page-922-3521-configure-the-mobile-application.php>
- Expo SDK 58 et Expo Go : <https://expo.dev/changelog/sdk-58> — <https://expo.dev/go> — <https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/>

À savoir :

- Depuis septembre 2026, PRONOTE (versions 2026.2.5 et suivantes) a changé sa façon de vérifier les connexions.
  La version 1.6.4 de la bibliothèque en tient compte. Un établissement resté sur une version plus ancienne de
  PRONOTE pourrait ne pas fonctionner.
- Si PRONOTE change à nouveau, la connexion peut casser jusqu'à la mise à jour de la bibliothèque
  (`npm install @blockshub/pawnote-lts@latest`). Tout le code qui dépend d'elle est dans `src/data/pronote/`.
- Certains établissements n'affichent pas de notes chiffrées (compétences seulement) : l'onglet Notes le dit.

---

## 5. Comment le code est rangé

```
index.js                  point d'entrée
src/app/                  les écrans (un fichier = un écran)
  bienvenue.tsx             accueil : « Se connecter » / « Essayer la démo »
  connexion/                choix de la méthode, QR code, adresse, page de connexion
  (tabs)/                   les 4 onglets : index (Aujourd'hui), emploi-du-temps, devoirs, notes
  compte.tsx                compte, réglages de la démo, déconnexion
  +not-found.tsx            adresse inconnue : retour au point de départ
src/components/           les morceaux d'écran réutilisés (carte du prochain cours, rangée d'un cours…)
src/theme/                couleurs, polices, couleur de chaque matière
src/data/
  types.ts                  la forme des données (cours, devoir, note)
  demo/                     les données fictives du mode démo
  pronote/                  tout ce qui parle à PRONOTE
src/state/                ce que l'appli retient (compte, données en mémoire, coches « Fait »)
src/lib/                  petites fonctions : dates, texte, calcul du prochain cours
tests/                    tests automatiques de la logique
```

Le mode démo et la vraie connexion fournissent exactement les mêmes objets (`src/data/types.ts`) :
les écrans ne font pas la différence.

Hors de l'appli elle-même :

```
.github/workflows/apk.yml             construit l'APK et la publie dans les Releases
.github/workflows/essai-android.yml   lance l'appli sur un Android virtuel (voir ci-dessous)
ci/essai_android.py                   le parcours déroulé pendant cet essai
```

### Vérifier le code

```
npm test            lance les tests automatiques
npm run typecheck   vérifie les types TypeScript
```

Sur GitHub, une deuxième recette (« Essai sur Android virtuel ») se lance à chaque envoi de code : elle installe
l'appli sur un Android virtuel et déroule la démo comme le ferait un élève (les quatre onglets, un devoir coché,
la fermeture puis la relance de l'appli, la déconnexion, les écrans de connexion, le mode sombre). Les captures
d'écran sont rangées dans un brouillon de Release, visible seulement du propriétaire du dépôt.

---

## 6. Limites connues de cette première version

- Ce qui a été vérifié : la logique (tests automatiques) et le parcours complet de la démo, dans un navigateur
  et **sur un Android virtuel** (installation de l'APK, démarrage, les quatre onglets, devoir coché retrouvé après
  fermeture de l'appli, déconnexion qui efface tout, mode sombre).
- Côté connexion, sur ce même Android virtuel : l'appli reconnaît un vrai serveur PRONOTE (le site de
  démonstration public), ouvre sa page de connexion officielle et reçoit le jeton que PRONOTE lui remet.
  **Reste à confirmer avec un vrai compte** : l'ouverture de la session avec ce jeton (le site de démonstration
  refuse les jetons), le QR code et le passage par un ENT.
- La coche « Fait » reste sur le téléphone : elle n'est pas envoyée à PRONOTE.
- Pas de notifications, pas de messagerie, pas d'absences ni de menus de cantine.
- Les pièces jointes des devoirs s'ouvrent dans le navigateur, et seulement quand l'appli est en ligne.
- Si la connexion se coupe exactement pendant une reconnexion, PRONOTE peut refuser le jeton suivant :
  l'appli le signale et il suffit de se reconnecter.
- L'APK construite par GitHub est signée avec une clé de test. Pour publier l'appli (sur le Play Store par
  exemple), il faudra ta propre clé de signature : <https://docs.expo.dev/build/introduction/>.

## Licence

La bibliothèque Pawnote-LTS est sous licence GPL-3.0-or-later ; ce projet l'est donc aussi (fichier `LICENSE`).
Tu peux l'utiliser et le modifier librement ; si tu le distribues, tu dois fournir le code source sous la même licence.

Polices : Bricolage Grotesque et Atkinson Hyperlegible Next (licence SIL Open Font).
