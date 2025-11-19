# Labyrinthe Infini

Un jeu de labyrinthe FPS rétro style Wolfenstein 3D, où vous devez explorer des labyrinthes infinis, trouver des zones de sécurité et vous échapper avant que le temps ne s'écoule.

## 🎮 Description

**Labyrinthe Infini** est un jeu d'exploration en première personne avec un système de raycasting 2.5D. Naviguez à travers des labyrinthes générés procéduralement, trouvez les zones de sécurité pour déverrouiller les portes, et survivez le plus longtemps possible !

## 🚀 Installation

```bash
npm install
```

## 🎯 Lancement

### Mode développement
```bash
npm run dev
```
Ouvrez votre navigateur à l'adresse indiquée (généralement `http://localhost:5173`)

### Build de production
```bash
npm run build
```

### Prévisualisation du build
```bash
npm run preview
```

## 🎮 Comment jouer

### Objectif
- Explorez les labyrinthes infinis
- Trouvez la **zone de sécurité** (colonne jaune lumineuse)
- Marchez dessus pour l'activer
- Vous avez **60 secondes** pour trouver et ouvrir la porte de sortie
- Le timer se réinitialise à chaque nouveau niveau
- Survivez le plus longtemps possible !

### Contrôles
- **Flèches** : Avancer/Reculer/Tourner
- **A/D** : Pas latéraux (strafe)
- **Entrée** : Ouvrir la porte
- **M** : Afficher la minimap (⚠ TRICHE ⚠)

### Règles du jeu
1. Trouvez la zone jaune et marchez dessus
2. Vous avez 60 secondes pour trouver la porte
3. Le temps débute après activation de la zone
4. La zone disparaît après activation
5. Le timer se réinitialise à chaque nouveau niveau

## 🛠️ Stack Technique

- **TypeScript** - Langage de développement
- **Vite** - Build tool et serveur de développement
- **HTML5 Canvas API** - Rendu 2D avec simulation 2.5D
- **Raycasting DDA** - Algorithme de rendu 2.5D (Digital Differential Analyzer)

## 📁 Structure du projet

```
src/
├── main.ts          # Boucle de jeu principale
├── player.ts        # Logique du joueur (mouvement, collisions)
├── world.ts         # Gestion du monde (segments, portes)
├── segment.ts       # Génération de labyrinthes procéduraux
├── renderer.ts      # Système de rendu avec raycasting
├── input.ts         # Gestion des entrées clavier
└── types.ts         # Types TypeScript partagés
```

## 🎨 Fonctionnalités

- ✅ Génération procédurale de labyrinthes
- ✅ Système de segments infinis
- ✅ Zones de sécurité avec activation
- ✅ Timer de 60 secondes par niveau
- ✅ Système de score (niveaux complétés)
- ✅ Minimap (mode triche)
- ✅ Écran de démarrage avec règles
- ✅ Écran Game Over avec score et rejouer

## 🎯 Mécaniques de jeu

### Zones de sécurité
- Colonnes lumineuses jaunes/vertes (jaune = inactive, vert = activée)
- Visibles de tous les côtés (rendu comme murs transparents)
- Disparaissent après activation
- Nécessaires pour ouvrir la porte de sortie

### Système de niveaux
- Chaque segment est un labyrinthe unique
- Les portes se verrouillent derrière vous
- Nouveau niveau généré automatiquement
- Score = nombre de niveaux complétés

### Timer
- Démarre après activation de la zone
- 60 secondes pour trouver la porte
- Se réinitialise à chaque nouveau niveau
- Game Over si le temps s'écoule

## 🚀 Déploiement sur GitHub Pages

Le projet est configuré pour se déployer automatiquement sur GitHub Pages via GitHub Actions.

### Configuration automatique

1. **Activer GitHub Pages** dans les paramètres du repository :
   - Allez dans `Settings` > `Pages`
   - Source : `GitHub Actions`

2. **Le workflow se déclenche automatiquement** :
   - À chaque push sur `main` ou `master`
   - Ou manuellement via l'onglet `Actions`

3. **Le site sera disponible** à :
   - `https://yoanbernabeu.github.io/Labyrinthe-Infini/`

### Configuration manuelle

**⚠️ IMPORTANT :** Si votre repository GitHub a un nom différent de `Labyrinthe-Infini`, modifiez le fichier `vite.config.ts` :

```typescript
const REPO_NAME = 'VOTRE-NOM-DE-REPO'  // Changez cette ligne
```

**Note :** Le workflow GitHub Actions détecte automatiquement le nom du repository, donc normalement aucune modification n'est nécessaire.

### Résolution des problèmes 404

Si les fichiers JS/CSS retournent une erreur 404 :
1. Vérifiez que le nom dans `vite.config.ts` correspond exactement au nom de votre repository GitHub
2. Assurez-vous que le fichier `.nojekyll` est présent à la racine
3. Vérifiez que GitHub Pages utilise bien "GitHub Actions" comme source
4. Le workflow définit automatiquement `GITHUB_PAGES=true` lors du build

## 📝 Notes de développement

Le projet utilise un système de raycasting pour créer l'illusion de 3D dans un environnement 2D. Les labyrinthes sont générés avec un algorithme de "Recursive Backtracker" simplifié.

## 📄 Licence

Projet privé - Tous droits réservés
