import type { RaycastResult, RaycastHit } from './types';
import { Player } from './player';
import { WorldManager } from './world';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  public showMinimap: boolean = false; // Minimap masquée par défaut

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  toggleMinimap(): void {
    this.showMinimap = !this.showMinimap;
  }

  // Raycasting DDA (Digital Differential Analyzer)
  private raycast(
    startX: number,
    startY: number,
    angle: number,
    world: WorldManager
  ): RaycastResult {
    const dirX = Math.sin(angle);
    const dirY = -Math.cos(angle);

    // Position actuelle dans la grille
    let mapX = Math.floor(startX);
    let mapY = Math.floor(startY);

    // Longueur du rayon d'un côté X ou Y à l'autre
    const deltaDistX = Math.abs(1 / dirX);
    const deltaDistY = Math.abs(1 / dirY);

    // Direction du pas (1 ou -1)
    let stepX: number;
    let stepY: number;

    // Distance initiale jusqu'au prochain côté X ou Y
    let sideDistX: number;
    let sideDistY: number;

    // Calculer stepX et sideDistX
    if (dirX < 0) {
      stepX = -1;
      sideDistX = (startX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - startX) * deltaDistX;
    }

    // Calculer stepY et sideDistY
    if (dirY < 0) {
      stepY = -1;
      sideDistY = (startY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - startY) * deltaDistY;
    }

    // DDA : avancer jusqu'à toucher un mur ou une porte
    // On enregistre tous les hits (zones transparentes + mur final)
    const hits: RaycastHit[] = [];
    let hit = false;

    while (!hit) {
      // Avancer d'un côté ou de l'autre selon la distance la plus courte
      let side: 'north' | 'south' | 'east' | 'west';
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = stepX > 0 ? 'east' : 'west';
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = stepY > 0 ? 'south' : 'north';
      }

      // Vérifier ce qu'on a touché (cellule directement touchée + adjacentes pour les zones)
      const checkCells: Array<{x: number, y: number, side: 'north' | 'south' | 'east' | 'west'}> = [
        { x: mapX, y: mapY, side: side } // Cellule directement touchée
      ];
      
      // Ajouter les cellules adjacentes selon la direction du pas
      if (side === 'east' || side === 'west') {
        // Si on avance en X, vérifier les cellules en Y±1 (haut/bas)
        checkCells.push({ x: mapX, y: mapY - 1, side: 'north' });
        checkCells.push({ x: mapX, y: mapY + 1, side: 'south' });
      } else {
        // Si on avance en Y, vérifier les cellules en X±1 (gauche/droite)
        checkCells.push({ x: mapX - 1, y: mapY, side: 'west' });
        checkCells.push({ x: mapX + 1, y: mapY, side: 'east' });
      }
      
      // Vérifier toutes les cellules (directe + adjacentes)
      for (const check of checkCells) {
        const adjCellType = world.getCell(check.x, check.y);
        
        if (adjCellType === 1 || adjCellType === 2) { // 1=Mur, 2=Porte fermée (opaque)
          // Ne traiter que la cellule directement touchée pour les murs opaques
          if (check.x === mapX && check.y === mapY) {
            hit = true;
            
            // Calculer la distance perpendiculaire au mur
            let perpWallDist: number;
            if (check.side === 'east' || check.side === 'west') {
              perpWallDist = (check.x - startX + (1 - stepX) / 2) / dirX;
            } else {
              perpWallDist = (check.y - startY + (1 - stepY) / 2) / dirY;
            }

            // Calculer la position X sur le mur pour le texture mapping
            let wallX: number;
            if (check.side === 'east' || check.side === 'west') {
              wallX = startY + perpWallDist * dirY;
            } else {
              wallX = startX + perpWallDist * dirX;
            }
            wallX -= Math.floor(wallX);
            
            // Récupérer les infos du segment pour la couleur
            const segment = world.getSegmentAt(check.x, check.y);
            let wallColor: string | undefined;
            let segmentId: number | undefined;
            if (segment) {
                wallColor = segment.wallColor;
                segmentId = segment.id;
            }
            
            hits.push({
              distance: perpWallDist,
              wallX: wallX,
              side: check.side,
              type: adjCellType,
              wallColor: wallColor,
              segmentId: segmentId
            });
          }
        } else if (adjCellType === 4 || adjCellType === 5) { // Zone transparente
          // Pour les zones, on peut les voir même si elles sont adjacentes
          // Utiliser la même méthode de calcul de distance perpendiculaire que pour les murs
          let perpWallDist: number;
          
          if (check.side === 'east' || check.side === 'west') {
            // Zone à gauche ou droite : distance perpendiculaire au plan vertical
            // Le plan vertical est à check.x + (0.5 si east, -0.5 si west)
            const wallXPos = check.side === 'east' ? check.x + 0.5 : check.x - 0.5;
            perpWallDist = (wallXPos - startX) / dirX;
          } else {
            // Zone en haut ou bas : distance perpendiculaire au plan horizontal
            // Le plan horizontal est à check.y + (0.5 si south, -0.5 si north)
            const wallYPos = check.side === 'south' ? check.y + 0.5 : check.y - 0.5;
            perpWallDist = (wallYPos - startY) / dirY;
          }
          
          // Calculer wallX pour le côté approprié (position sur le mur)
          let wallX: number;
          if (check.side === 'east' || check.side === 'west') {
            // Pour un mur vertical, wallX est la position Y sur le mur
            wallX = startY + perpWallDist * dirY;
            wallX -= Math.floor(wallX);
          } else {
            // Pour un mur horizontal, wallX est la position X sur le mur
            wallX = startX + perpWallDist * dirX;
            wallX -= Math.floor(wallX);
          }
          
          const segment = world.getSegmentAt(check.x, check.y);
          let wallColor: string | undefined;
          let segmentId: number | undefined;
          if (segment) {
              wallColor = segment.wallColor;
              segmentId = segment.id;
          }
          
          // Vérifier qu'on n'a pas déjà ajouté cette zone (éviter les doublons)
          const alreadyAdded = hits.some(h => 
            Math.abs(h.distance - perpWallDist) < 0.01 &&
            h.type === adjCellType
          );
          
          // Ne pas ajouter si la distance est négative (derrière le joueur) ou trop proche
          if (!alreadyAdded && perpWallDist > 0.1) {
            hits.push({
              distance: perpWallDist,
              wallX: wallX,
              side: check.side,
              type: adjCellType,
              wallColor: wallColor,
              segmentId: segmentId
            });
          }
        }
      }
      
      // Si on a touché un mur opaque, arrêter
      if (hit) {
        break;
      }
    }

    return { hits };
  }

  // Rendu principal avec raycasting
  render(player: Player, world: WorldManager): void {
    // Effacer le canvas
    // Plafond (gris foncé)
    this.ctx.fillStyle = '#333333';
    this.ctx.fillRect(0, 0, this.width, this.height / 2);

    // Sol (gris clair)
    this.ctx.fillStyle = '#666666';
    this.ctx.fillRect(0, this.height / 2, this.width, this.height / 2);

    // Raycasting pour chaque colonne de pixels
    const numRays = this.width;
    const fov = player.fov;
    const angleStep = fov / numRays;
    const startAngle = player.angle - fov / 2;
    
    // Buffer de profondeur pour les sprites
    const zBuffer = new Array(this.width).fill(0);

    for (let x = 0; x < numRays; x++) {
      const rayAngle = startAngle + x * angleStep;
      const result = this.raycast(
        player.position.x,
        player.position.y,
        rayAngle,
        world
      );

      // Stocker la distance du mur le plus proche pour le z-buffer
      if (result.hits.length > 0) {
        zBuffer[x] = result.hits[result.hits.length - 1].distance;
      }

      // Dessiner tous les hits du plus loin au plus proche (fond -> avant-plan)
      for (let i = result.hits.length - 1; i >= 0; i--) {
        const hit = result.hits[i];
        
        // Calculer la hauteur du mur à l'écran
        const lineHeight = this.height / hit.distance;

        // Position de début et fin de la ligne
        const drawStart = Math.max(0, this.height / 2 - lineHeight / 2);
        const drawEnd = Math.min(this.height, this.height / 2 + lineHeight / 2);

        // Couleur du pixel
        let r: number, g: number, b: number;
        let isTransparent = false;
        
        if (hit.type === 2) {
          // PORTE (Design procédural)
          // Cadre sombre sur les bords
          if (hit.wallX < 0.05 || hit.wallX > 0.95) {
             r = 40; g = 40; b = 40; // Gris foncé (Cadre)
          } else {
             // Intérieur de la porte
             // Couleur de base Cyan foncé
             r = 0; g = 100; b = 100;
             
             // Rayures verticales style "sci-fi" ou "grille"
             if (Math.floor(hit.wallX * 20) % 2 === 0) {
               r = 0; g = 120; b = 120; // Rayure plus claire
             }
             
             // Poignée (bande noire verticale à droite)
             if (hit.wallX > 0.8 && hit.wallX < 0.85) {
               r = 20; g = 20; b = 20; // Poignée
             }
          }
        } else if (hit.type === 4 || hit.type === 5) {
          // ZONE TRANSPARENTE
          isTransparent = true;
          if (hit.type === 5) {
            // Zone activée (vert)
            r = 0; g = 255; b = 0;
          } else {
            // Zone non activée (or)
            r = 255; g = 215; b = 0;
          }
        } else {
          // MUR
          let color: string;
          // Utiliser la couleur du segment si disponible, sinon marron par défaut
          const baseWallColor = hit.wallColor || '#8B4513';
          
          if (hit.side === 'north' || hit.side === 'south') {
            color = baseWallColor;
          } else {
            // Version plus sombre pour les côtés Est/Ouest
            // Parsing manuel pour assombrir
            const rBase = parseInt(baseWallColor.slice(1, 3), 16);
            const gBase = parseInt(baseWallColor.slice(3, 5), 16);
            const bBase = parseInt(baseWallColor.slice(5, 7), 16);
            
            color = `rgb(${Math.floor(rBase * 0.7)}, ${Math.floor(gBase * 0.7)}, ${Math.floor(bBase * 0.7)})`;
          }
          
          // Si c'est une couleur RGB (retournée par le bloc précédent), on doit la parser différemment
          // Simplification : on suppose que wallColor est toujours Hex pour l'instant dans segment.ts
          
          if (color.startsWith('#')) {
              r = parseInt(color.slice(1, 3), 16);
              g = parseInt(color.slice(3, 5), 16);
              b = parseInt(color.slice(5, 7), 16);
          } else {
              // Déjà en rgb(...)
              const parts = color.match(/\d+/g);
              if (parts) {
                  r = parseInt(parts[0]);
                  g = parseInt(parts[1]);
                  b = parseInt(parts[2]);
              } else {
                  r = 139; g = 69; b = 19; // Fallback Marron
              }
          }
        }

        // Assombrir selon la distance (effet de profondeur)
        const brightness = Math.max(0.1, 1.0 - hit.distance * (hit.type === 2 ? 0.05 : 0.1));
        
        if (isTransparent) {
          // Pour les zones transparentes, utiliser fillRect avec alpha
          this.ctx.fillStyle = `rgba(${Math.floor(r * brightness)}, ${Math.floor(g * brightness)}, ${Math.floor(b * brightness)}, 0.5)`;
          this.ctx.fillRect(x, drawStart, 1, drawEnd - drawStart);
          
          // Bordure brillante
          this.ctx.strokeStyle = `rgba(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)}, 0.8)`;
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          this.ctx.moveTo(x, drawStart);
          this.ctx.lineTo(x, drawEnd);
          this.ctx.stroke();
        } else {
          // Pour les murs opaques, utiliser stroke comme avant
          const darkenedColor = `rgb(${Math.floor(r * brightness)}, ${Math.floor(g * brightness)}, ${Math.floor(b * brightness)})`;
          this.ctx.strokeStyle = darkenedColor;
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          this.ctx.moveTo(x, drawStart);
          this.ctx.lineTo(x, drawEnd);
          this.ctx.stroke();
        }
      }
    }

    // Les zones sont maintenant rendues dans le raycasting (comme murs transparents)

    // Mini-map de debug (en haut à droite)
    if (this.showMinimap) {
      this.renderMinimap(player, world);
    }
  }

  // Mini-map pour le debug
  private renderMinimap(player: Player, world: WorldManager): void {
    const minimapSize = 150;
    const minimapX = this.width - minimapSize - 10;
    const minimapY = 10;
    
    // On affiche une zone de 32x32 autour du joueur
    const viewRange = 16;
    const cellSize = minimapSize / (viewRange * 2);

    // Fond de la minimap
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(minimapX, minimapY, minimapSize, minimapSize);
    
    // Centre de la minimap (position du joueur sur l'écran)
    const centerX = minimapX + minimapSize / 2;
    const centerY = minimapY + minimapSize / 2;

    // Dessiner la map autour du joueur
    const startMapX = Math.floor(player.position.x - viewRange);
    const endMapX = Math.floor(player.position.x + viewRange);
    const startMapY = Math.floor(player.position.y - viewRange);
    const endMapY = Math.floor(player.position.y + viewRange);

    for (let y = startMapY; y <= endMapY; y++) {
      for (let x = startMapX; x <= endMapX; x++) {
        // Vérifier si on est dans un segment valide
        const segment = world.getSegmentAt(x, y);
        if (!segment) continue; // Ne rien dessiner pour le vide intersidéral

        const cell = world.getCell(x, y);
        
        if (cell !== 0) { // Si ce n'est pas vide
          // Position sur la minimap
          const drawX = centerX + (x - player.position.x) * cellSize;
          const drawY = centerY + (y - player.position.y) * cellSize;
          
          // Clip pour ne pas dessiner hors de la minimap
          if (drawX >= minimapX && drawX < minimapX + minimapSize &&
              drawY >= minimapY && drawY < minimapY + minimapSize) {
            
            if (cell === 1) {
              this.ctx.fillStyle = '#fff'; // Mur = Blanc
            } else if (cell === 2) {
              this.ctx.fillStyle = '#00f'; // Porte fermée = Bleu
            } else if (cell === 3) {
              this.ctx.fillStyle = '#0ff'; // Porte ouverte = Cyan (debug)
            } else if (cell === 4) {
              this.ctx.fillStyle = '#FFD700'; // Clé = Or
            } else if (cell === 5) {
              this.ctx.fillStyle = '#00FF00'; // Zone activée = Vert
            }
            
            this.ctx.fillRect(drawX, drawY, cellSize + 1, cellSize + 1);
          }
        }
      }
    }

    // Dessiner le joueur (au centre)
    this.ctx.fillStyle = '#0f0';
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
    this.ctx.fill();

    // Direction du joueur
    const dirLength = 10;
    this.ctx.strokeStyle = '#0f0';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.lineTo(
      centerX + Math.sin(player.angle) * dirLength,
      centerY - Math.cos(player.angle) * dirLength
    );
    this.ctx.stroke();
  }
}
