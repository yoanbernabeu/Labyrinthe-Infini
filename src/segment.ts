import type { Vector2, CellType } from './types';

export class Segment {
  id: number;
  width: number;
  height: number;
  mapData: CellType[];
  entryPosition: Vector2;
  exitPosition: Vector2;
  offsetY: number; // Décalage Y global de ce segment dans le monde
  isActive: boolean = true;
  wallColor: string; // Couleur des murs pour ce segment
  keyPosition: Vector2 | null = null; // Position de la clé (si elle existe encore)

  constructor(id: number, width: number, height: number, entryPos: Vector2, offsetY: number) {
    this.id = id;
    this.width = width;
    this.height = height;
    this.entryPosition = entryPos;
    this.offsetY = offsetY;
    this.mapData = new Array(width * height).fill(1); // Remplir de murs par défaut
    
    // Définir la couleur du mur selon l'ID du segment
    // Palette style Wolfenstein : Marron, Vert Olive, Bleu Ardoise, Gris, Rouge Sombre
    const palette = ['#8B4513', '#556B2F', '#483D8B', '#696969', '#8B0000'];
    this.wallColor = palette[this.id % palette.length];
    
    // Générer le labyrinthe
    this.generateMaze();
    
    // Définir une sortie (pour l'instant temporaire, sera raffinée)
    // On cherche un point éloigné de l'entrée
    this.exitPosition = this.findExitPosition();
    
    // Ouvrir l'entrée et la sortie et le chemin vers le bord
    this.openPathToBorder(this.entryPosition, 'south'); // Entrée en bas (Y grand) -> aller vers le bord sud
    this.openPathToBorder(this.exitPosition, 'north'); // Sortie en haut (Y petit) -> aller vers le bord nord

    // Placer la clé quelque part dans le labyrinthe
    this.placeKey();
  }

  private placeKey(): void {
    // Chercher une position vide éloignée de l'entrée et de la sortie
    let bestPos: Vector2 = { x: 0, y: 0 };
    let maxDist = 0;
    
    for (let i = 0; i < 50; i++) {
      const x = Math.floor(Math.random() * (this.width - 2)) + 1;
      const y = Math.floor(Math.random() * (this.height - 2)) + 1;
      
      if (this.getCell(x, y) === 0) {
        const distEntry = Math.sqrt((x - this.entryPosition.x) ** 2 + (y - this.entryPosition.y) ** 2);
        const distExit = Math.sqrt((x - this.exitPosition.x) ** 2 + (y - this.exitPosition.y) ** 2);
        const minDist = Math.min(distEntry, distExit);
        
        if (minDist > maxDist) {
          maxDist = minDist;
          bestPos = { x, y };
        }
      }
    }
    
    if (maxDist > 0) {
      this.setCell(bestPos.x, bestPos.y, 4); // 4 = Clé
      this.keyPosition = bestPos;
    }
  }

  // Ouvrir un chemin de la position jusqu'au bord du segment
  private openPathToBorder(pos: Vector2, direction: 'north' | 'south'): void {
    // Ouvrir la position actuelle
    this.setCell(Math.floor(pos.x), Math.floor(pos.y), 0);
    
    // Creuser vers le bord pour assurer la continuité avec le segment adjacent
    const x = Math.floor(pos.x);
    const y = Math.floor(pos.y);
    
    if (direction === 'north') {
      // Vers Y=0 (Haut du segment)
      for (let i = y - 1; i >= 0; i--) {
        this.setCell(x, i, 0);
      }
    } else {
      // Vers Y=height-1 (Bas du segment)
      for (let i = y + 1; i < this.height; i++) {
        this.setCell(x, i, 0);
      }
    }
  }

  // Obtenir la valeur d'une cellule (local coordinates)
  getCell(x: number, y: number): CellType {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return 1; // Mur hors limites
    }
    return this.mapData[y * this.width + x];
  }

  // Définir la valeur d'une cellule
  setCell(x: number, y: number, value: CellType): void {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.mapData[y * this.width + x] = value;
    }
  }

  // Génération de labyrinthe (Recursive Backtracker simplifié)
  private generateMaze(): void {
    // Commencer à l'entrée
    const startX = Math.floor(this.entryPosition.x);
    const startY = Math.floor(this.entryPosition.y);
    
    // Pile pour le backtracking
    const stack: Vector2[] = [{ x: startX, y: startY }];
    const visited = new Set<string>();
    visited.add(`${startX},${startY}`);
    
    // Creuser le point de départ
    this.setCell(startX, startY, 0);

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const neighbors = this.getUnvisitedNeighbors(current, visited);

      if (neighbors.length > 0) {
        // Choisir un voisin au hasard
        const next = neighbors[Math.floor(Math.random() * neighbors.length)];
        
        // Creuser le chemin (supprimer le mur entre current et next)
        const wallX = (current.x + next.x) / 2;
        const wallY = (current.y + next.y) / 2;
        
        this.setCell(next.x, next.y, 0);
        this.setCell(wallX, wallY, 0); // Casser le mur intermédiaire (car on saute de 2 en 2)
        
        visited.add(`${next.x},${next.y}`);
        stack.push(next);
      } else {
        stack.pop();
      }
    }
    
    // Ajouter un peu de bruit / ouvrir des passages supplémentaires pour éviter d'être trop linéaire
    // et faciliter la navigation (boucles)
    for (let i = 0; i < (this.width * this.height) / 10; i++) {
      const rx = Math.floor(Math.random() * (this.width - 2)) + 1;
      const ry = Math.floor(Math.random() * (this.height - 2)) + 1;
      if (this.getCell(rx, ry) === 1) {
        // Vérifier si ça connecte deux espaces vides
        let emptyNeighbors = 0;
        if (this.getCell(rx + 1, ry) === 0) emptyNeighbors++;
        if (this.getCell(rx - 1, ry) === 0) emptyNeighbors++;
        if (this.getCell(rx, ry + 1) === 0) emptyNeighbors++;
        if (this.getCell(rx, ry - 1) === 0) emptyNeighbors++;
        
        if (emptyNeighbors >= 2) {
           this.setCell(rx, ry, 0);
        }
      }
    }
  }

  private getUnvisitedNeighbors(pos: Vector2, visited: Set<string>): Vector2[] {
    const neighbors: Vector2[] = [];
    // Sauter de 2 cases pour laisser les murs
    const directions = [
      { x: 0, y: -2 }, // Nord
      { x: 0, y: 2 },  // Sud
      { x: 2, y: 0 },  // Est
      { x: -2, y: 0 }  // Ouest
    ];

    for (const dir of directions) {
      const nx = pos.x + dir.x;
      const ny = pos.y + dir.y;

      // Vérifier les limites (en laissant une marge de 1 pour les murs extérieurs)
      if (nx > 0 && nx < this.width - 1 && ny > 0 && ny < this.height - 1) {
        if (!visited.has(`${nx},${ny}`)) {
          neighbors.push({ x: nx, y: ny });
        }
      }
    }

    return neighbors;
  }

  private findExitPosition(): Vector2 {
    // Chercher une position vide le plus loin possible de l'entrée (idéalement vers le Nord/Haut)
    // Dans notre système, on progresse vers Y négatif (Nord)
    // Donc on cherche une case vide près de Y=1 (haut du segment local)
    
    const candidates: Vector2[] = [];
    
    // Scanner la partie haute du segment (premières lignes)
    for (let y = 1; y < 4; y++) {
      for (let x = 1; x < this.width - 1; x++) {
        if (this.getCell(x, y) === 0) {
          candidates.push({ x, y });
        }
      }
    }

    if (candidates.length > 0) {
      // Retourner un candidat au hasard
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    
    // Fallback : Scanner tout le segment
    for (let y = 1; y < this.height - 1; y++) {
        for (let x = 1; x < this.width - 1; x++) {
            if (this.getCell(x, y) === 0 && (x !== this.entryPosition.x || y !== this.entryPosition.y)) {
                return {x, y};
            }
        }
    }

    return { x: this.width / 2, y: 1 }; // Fallback ultime (ne devrait pas arriver si maze généré)
  }
}

