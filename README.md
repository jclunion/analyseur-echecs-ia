# ♟️ Analyseur de Parties d'Échecs IA - Club d'échecs Brétigny-Saint-Michel

Bienvenue dans l'**Analyseur de Parties d'Échecs IA**, une application web moderne et performante conçue spécialement pour le **Club d'échecs Brétigny-Saint-Michel**. Ce projet permet d'importer des parties (format PGN), de les faire analyser coup par coup par le puissant moteur **Stockfish 10** en local, puis de générer un rapport de coaching complet grâce à l'intelligence artificielle **OpenAI (gpt-5)**.

---

## ✨ Fonctionnalités Principales

### 1. Analyse Technique (Stockfish Web Worker)
* **Import PGN** : Lecture et extraction automatique des données des joueurs (Nom, Elo) depuis n'importe quel fichier PGN standard.
* **Moteur Local** : Évaluation des positions et calcul de l'avantage (Centipawns) réalisés entièrement dans votre navigateur grâce à un Web Worker Stockfish (aucune latence réseau).
* **Classification des coups** : Catégorisation intelligente de chaque coup joué (Excellent, Bon, Imprécision, Erreur, Gaffe) par rapport au meilleur coup suggéré par l'ordinateur.
* **Précision Globale** : Calcul d'un pourcentage de précision réaliste (Accuracy) pour les Blancs et les Noirs.

### 2. Interface Utilisateur Premium
* **Échiquier Interactif** : Navigation fluide coup par coup, avec surbrillance des cases et possibilité de retourner l'échiquier.
* **Historique des Coups** : Liste des coups cliquable et annotée visuellement avec la classification (Gaffes en rouge, Excellents en vert, etc.).
* **Design Moderne** : Interface soignée utilisant Tailwind CSS et les composants Shadcn UI, optimisée pour le thème sombre (Dark Mode) avec un style premium.
* **Personnalisation Club** : Intégration du logo officiel et du nom du **Club d'échecs Brétigny-Saint-Michel**.

### 3. Entraîneur IA (OpenAI)
* **Rapport Stratégique** : Une fois l'analyse Stockfish terminée, une IA (gpt-5) dresse un bilan textuel complet en français de la partie.
* **Axes d'Amélioration** : L'IA identifie les faiblesses récurrentes et donne des conseils personnalisés aux deux joueurs.
* **Moments Critiques** : Détection et explication des tournants de la partie.
* **Fallback Local** : En cas de problème de connexion à OpenAI (clé manquante ou modèle non autorisé), l'application génère un rapport d'analyse algorithmique local hors-ligne pour ne jamais laisser l'utilisateur sans retour.

---

## 🛠️ Stack Technique

* **Framework :** Next.js 14+ (App Router)
* **Langage :** TypeScript
* **Style :** Tailwind CSS + composants UI (inspiré de Shadcn)
* **Échiquier :** `react-chessboard`
* **Logique Échecs :** `chess.js`
* **Moteur d'analyse :** Stockfish 10 (version WebAssembly / Web Worker)
* **IA Générative :** API OpenAI

---

## 🚀 Instructions pour le Développement (Serveur Local)

Pour lancer le projet sur votre machine en environnement de développement, suivez ces étapes :

### Prérequis
* Node.js (version 18 ou supérieure recommandée)
* npm (installé avec Node.js)

### 1. Installation
Clonez le dépôt (ou téléchargez les fichiers du projet) et installez les dépendances :
```bash
npm install
```

### 2. Configuration des Variables d'Environnement
Pour utiliser l'analyse avancée par IA de l'entraîneur virtuel, vous devez fournir une clé API OpenAI valide.
Créez un fichier **`.env.local`** à la racine du projet et ajoutez-y la ligne suivante :
```env
CHESS_OPENAI_KEY=sk-proj-VOTRE_VRAIE_CLE_API_OPENAI
```
*(Remarque : Nous utilisons `CHESS_OPENAI_KEY` au lieu de `OPENAI_API_KEY` pour éviter tout conflit avec des variables système préexistantes sur votre machine).*

### 3. Lancement du Serveur
Démarrez le serveur de développement avec la commande suivante :
```bash
npm run dev
```

### 4. Utilisation
* Ouvrez votre navigateur sur **[http://localhost:3000](http://localhost:3000)**.
* Collez le texte d'une partie au format PGN dans la zone prévue à cet effet.
* Cliquez sur le bouton d'analyse.
* Naviguez dans les coups, consultez les statistiques et cliquez sur le bouton **Générer le Rapport IA** pour lancer le coaching personnalisé !

---

## 📂 Architecture Clé du Projet

* **`src/app/page.tsx`** : Point d'entrée de l'application, gère la mise en page (grille) et les états globaux.
* **`src/components/chess/`** : Contient tous les composants métiers (Échiquier, Historique, Tableau de Bord, Formulaire).
* **`src/hooks/useStockfish.ts`** : Hook React robuste gérant le cycle de vie du Web Worker Stockfish (chargé depuis `/public/stockfish.js`).
* **`src/lib/openai.ts`** : Logique de communication avec l'API OpenAI (modèle `gpt-5`) et gestion des replis (erreurs 401, 403, ou sans clé).
* **`public/logo-club.png`** : Le logo officiel du club.

---

*Créé et maintenu pour le Club d'échecs Brétigny-Saint-Michel.* ♟️🏆
