import { Segment } from './segment';
import type { CellType } from './types';

export class WorldManager {
  private segments: Segment[] = [];
  
  // Taille d'une cellule en unités du monde
  cellSize: number = 1.0;

  constructor() {
    // Initialiser le premier segment
    // Le premier segment commence à Y=0 et va jusqu'à Y=16 (dans notre repère local, mais globalement on va vers le négatif ?)
    // Simplifions : Le monde grandit vers le "Haut" (Y négatif).
    // Segment 0 : offsetY = 0. Couvre 0 à 16.
    // Entrée à (8, 14) (bas), Sortie générée en haut.
    this.createFirstSegment();
  }

  private createFirstSegment(): void {
    const startSegment = new Segment(0, 16, 16, { x: 8, y: 14 }, 0);
    this.segments.push(startSegment);
    
    // Créer tout de suite le segment suivant pour voir la porte
    this.generateNextSegment();
  }

  generateNextSegment(): void {
    const lastSegment = this.segments[this.segments.length - 1];
    const newId = lastSegment.id + 1;
    
    const width = 16;
    const height = 16;
    
    // Calcul de l'offset pour aligner l'entrée du nouveau avec la sortie du dernier
    const entryX = lastSegment.exitPosition.x;
    const newOffsetY = lastSegment.offsetY - height;
    
    // L'entrée doit correspondre à la sortie du précédent en X.
    // Et en Y local, c'est la dernière ligne (height-1).
    const entryPos = { x: entryX, y: height - 1 };
    
    const newSegment = new Segment(newId, width, height, entryPos, newOffsetY);
    
    // On marque la porte de sortie du précédent comme une "PORTE" (type 2)
    // pour qu'on puisse la voir et interagir.
    lastSegment.setCell(lastSegment.exitPosition.x, lastSegment.exitPosition.y, 2);
    
    this.segments.push(newSegment);
    
    // Limiter le nombre de segments gardés en mémoire (ex: 3)
    if (this.segments.length > 3) {
      this.segments.shift(); // Supprimer le plus vieux
    }
  }
  
  // Vérifier si le joueur a changé de segment et fermer la porte derrière lui
  checkPlayerSegmentTransition(playerX: number, playerY: number): void {
    const currentSegment = this.getSegmentAt(playerX, playerY);
    
    if (!currentSegment) return;
    
    // Vérifier tous les segments précédents pour fermer leurs portes si le joueur les a quittés
    for (const segment of this.segments) {
      // Si ce n'est pas le segment courant
      if (segment !== currentSegment) {
        // Vérifier si le joueur est maintenant dans un segment avec un ID plus grand
        // (il a progressé vers l'avant)
        if (currentSegment.id > segment.id) {
          // Le joueur a quitté ce segment, fermer sa porte de sortie
          const exitX = Math.floor(segment.exitPosition.x);
          const exitY = Math.floor(segment.exitPosition.y);
          const cell = segment.getCell(exitX, exitY);
          
          // Si la porte est ouverte (type 3), la fermer (type 1 = mur)
          if (cell === 3) {
            segment.setCell(exitX, exitY, 1);
            console.log(`Porte du niveau ${segment.id + 1} verrouillée derrière vous`);
          }
        }
      }
    }
    
    // S'assurer que le segment suivant existe (pour avoir une porte de sortie)
    if (currentSegment === this.segments[this.segments.length - 1]) {
      this.generateNextSegment();
    }
  }

  // Convertir coord globale -> segment et coord locale
  getSegmentAndLocalPos(x: number, y: number): { segment: Segment | null, localX: number, localY: number } {
    // Trouver le segment qui contient ce Y
    for (const segment of this.segments) {
      if (y >= segment.offsetY && y < segment.offsetY + segment.height) {
        return {
          segment,
          localX: Math.floor(x),
          localY: Math.floor(y - segment.offsetY)
        };
      }
    }
    return { segment: null, localX: 0, localY: 0 };
  }

  // Vérifier si une position est un mur ou une porte fermée
  getCell(x: number, y: number): CellType {
    const { segment, localX, localY } = this.getSegmentAndLocalPos(x, y);
    
    if (!segment) {
      return 1; // Vide intersidéral = Mur
    }
    
    return segment.getCell(localX, localY);
  }

  isWall(x: number, y: number): boolean {
    const cell = this.getCell(x, y);
    return cell === 1 || cell === 2; // 1=Mur, 2=Porte fermée (bloquante)
  }
  
  isDoor(x: number, y: number): boolean {
    const cell = this.getCell(x, y);
    return cell === 2;
  }

  // Ouvrir une porte à une position donnée
  openDoor(x: number, y: number, hasKey: boolean): { success: boolean, message: string } {
    const { segment, localX, localY } = this.getSegmentAndLocalPos(x, y);
    
    if (segment && segment.getCell(localX, localY) === 2) {
      if (!hasKey) {
        return { success: false, message: "Il vous faut la clé !" };
      }
      
      segment.setCell(localX, localY, 3); // 3 = Porte ouverte
      
      // Si on ouvre une porte dans le dernier segment connu, c'est qu'on atteint la fin du monde actuel
      // Il faut générer la suite.
      if (segment === this.segments[this.segments.length - 1]) {
        this.generateNextSegment();
      }
      
      return { success: true, message: "Porte ouverte !" };
    }
    return { success: false, message: "" };
  }
  
  // Vérifier s'il y a une porte interactionnable à (x, y)
  canInteract(x: number, y: number): boolean {
    return this.isDoor(x, y);
  }

  // Obtenir le segment à une position donnée
  getSegmentAt(x: number, y: number): Segment | null {
    const { segment } = this.getSegmentAndLocalPos(x, y);
    return segment;
  }

  // Activer une zone (si on marche dessus)
  activateZone(x: number, y: number): { success: boolean, message: string } {
    const { segment, localX, localY } = this.getSegmentAndLocalPos(x, y);
    if (segment && (segment.getCell(localX, localY) === 4 || segment.getCell(localX, localY) === 5)) {
      // Supprimer la zone après activation (la rendre vide)
      segment.setCell(localX, localY, 0);
      // Mettre à jour keyPosition pour qu'elle ne soit plus détectée
      if (segment.keyPosition && 
          Math.floor(segment.keyPosition.x) === localX && 
          Math.floor(segment.keyPosition.y) === localY) {
        segment.keyPosition = null;
      }
      return { success: true, message: "Zone de sécurité activée. Accès autorisé." };
    }
    return { success: false, message: "" };
  }

  // Appelé quand le joueur bouge, pour gérer la logique de segment
  checkPlayerTransition(): void {
    // Si le joueur est passé dans le segment suivant (Y plus petit que le début du segment courant)
    // On considère le segment "courant" comme celui où est le joueur.
    // Si le joueur entre profondément dans le N+1, on peut supprimer le N-1.
  }
  
  getSegments(): Segment[] {
    return this.segments;
  }

  getAllZones(): { x: number, y: number, active: boolean }[] {
    const zones: { x: number, y: number, active: boolean }[] = [];
    for (const segment of this.segments) {
      if (segment.keyPosition) {
        const localX = Math.floor(segment.keyPosition.x);
        const localY = Math.floor(segment.keyPosition.y);
        const cell = segment.getCell(localX, localY);
        if (cell === 4 || cell === 5) {
            zones.push({
                x: segment.keyPosition.x,
                y: segment.keyPosition.y + segment.offsetY,
                active: cell === 5
            });
        }
      }
    }
    return zones;
  }

}
