import type { Vector2 } from './types';
import { WorldManager } from './world';

export class Player {
  position: Vector2;
  angle: number; // Angle de rotation en radians
  fov: number; // Field of View en radians (60 degrés)
  moveSpeed: number;
  rotationSpeed: number;
  radius: number; // Rayon de collision du joueur
  hasKey: boolean = false; // Si le joueur a trouvé la clé du niveau

  constructor(x: number, y: number) {
    this.position = { x, y };
    this.angle = 0; // Regarde vers le nord (axe Y négatif)
    this.fov = Math.PI / 3; // 60 degrés
    this.moveSpeed = 3.0;
    this.rotationSpeed = 2.0;
    this.radius = 0.2; // Rayon de collision pour éviter de se coincer dans les murs
  }

  // Mettre à jour la rotation basée sur les flèches directionnelles
  updateRotation(turnLeft: boolean, turnRight: boolean, deltaTime: number): void {
    if (turnLeft) {
      this.angle -= this.rotationSpeed * deltaTime;
    }
    if (turnRight) {
      this.angle += this.rotationSpeed * deltaTime;
    }
    // Normaliser l'angle entre 0 et 2π
    this.angle = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  }

  // Vérifier et appliquer les collisions glissantes
  private tryMove(newPos: Vector2, world: WorldManager): Vector2 {
    // Calculer le delta de mouvement
    const deltaX = Math.abs(newPos.x - this.position.x);
    const deltaY = Math.abs(newPos.y - this.position.y);
    
    // Vérifier d'abord l'axe avec le plus grand mouvement
    if (deltaY >= deltaX) {
      // Mouvement principalement en Y, vérifier Y d'abord
      const testY: Vector2 = { x: this.position.x, y: newPos.y };
      if (this.isValidPosition(testY, world)) {
        // Y est valide, vérifier X
        if (this.isValidPosition(newPos, world)) {
          return newPos; // Les deux axes sont valides
        } else {
          // X bloqué, garder Y (glissement le long du mur vertical)
          return testY;
        }
      } else {
        // Y bloqué, essayer X seulement
        const testX: Vector2 = { x: newPos.x, y: this.position.y };
        if (this.isValidPosition(testX, world)) {
          return testX; // Glissement le long du mur horizontal
        }
      }
    } else {
      // Mouvement principalement en X, vérifier X d'abord
      const testX: Vector2 = { x: newPos.x, y: this.position.y };
      if (this.isValidPosition(testX, world)) {
        // X est valide, vérifier Y
        if (this.isValidPosition(newPos, world)) {
          return newPos; // Les deux axes sont valides
        } else {
          // Y bloqué, garder X (glissement le long du mur horizontal)
          return testX;
        }
      } else {
        // X bloqué, essayer Y seulement
        const testY: Vector2 = { x: this.position.x, y: newPos.y };
        if (this.isValidPosition(testY, world)) {
          return testY; // Glissement le long du mur vertical
        }
      }
    }
    // Les deux axes sont bloqués, ne pas bouger
    return this.position;
  }

  // Vérifier si une position est valide (avec rayon de collision)
  private isValidPosition(pos: Vector2, world: WorldManager): boolean {
    // Vérifier plusieurs points autour du joueur pour le rayon de collision
    const checkPoints = [
      { x: pos.x, y: pos.y }, // Centre
      { x: pos.x + this.radius, y: pos.y }, // Droite
      { x: pos.x - this.radius, y: pos.y }, // Gauche
      { x: pos.x, y: pos.y + this.radius }, // Bas
      { x: pos.x, y: pos.y - this.radius }, // Haut
    ];

    for (const point of checkPoints) {
      if (world.isWall(point.x, point.y)) {
        return false;
      }
    }
    return true;
  }

  // Mettre à jour le joueur avec les inputs
  update(
    forward: boolean,
    backward: boolean,
    turnLeft: boolean,
    turnRight: boolean,
    strafeLeft: boolean,
    strafeRight: boolean,
    deltaTime: number,
    world: WorldManager
  ): void {
    // Rotation avec les flèches gauche/droite
    this.updateRotation(turnLeft, turnRight, deltaTime);

    // Calculer le vecteur de mouvement combiné
    let moveX = 0;
    let moveY = 0;

    // Avancer/Reculer (flèches haut/bas ou W/S)
    if (forward) {
      const forwardX = Math.sin(this.angle) * this.moveSpeed * deltaTime;
      const forwardY = -Math.cos(this.angle) * this.moveSpeed * deltaTime;
      moveX += forwardX;
      moveY += forwardY;
    }
    if (backward) {
      const backwardX = -Math.sin(this.angle) * this.moveSpeed * deltaTime;
      const backwardY = Math.cos(this.angle) * this.moveSpeed * deltaTime;
      moveX += backwardX;
      moveY += backwardY;
    }

    // Pas latéraux (A/D ou Q/D pour strafe)
    if (strafeLeft) {
      moveX -= Math.cos(this.angle) * this.moveSpeed * deltaTime;
      moveY -= Math.sin(this.angle) * this.moveSpeed * deltaTime;
    }
    if (strafeRight) {
      moveX += Math.cos(this.angle) * this.moveSpeed * deltaTime;
      moveY += Math.sin(this.angle) * this.moveSpeed * deltaTime;
    }

    // Normaliser le vecteur seulement si plusieurs touches sont pressées (pour éviter d'aller plus vite en diagonale)
    const magnitude = Math.sqrt(moveX * moveX + moveY * moveY);
    if (magnitude > 0) {
      // Compter combien de directions sont actives
      const activeDirections = [forward, backward, strafeLeft, strafeRight].filter(Boolean).length;
      
      // Normaliser seulement si plusieurs directions sont actives
      if (activeDirections > 1) {
        const normalizedMagnitude = Math.min(magnitude, this.moveSpeed * deltaTime);
        moveX = (moveX / magnitude) * normalizedMagnitude;
        moveY = (moveY / magnitude) * normalizedMagnitude;
      }
      // Sinon, garder le mouvement tel quel (déjà à la bonne vitesse)
    }

    // Calculer la nouvelle position désirée
    const desiredX = this.position.x + moveX;
    const desiredY = this.position.y + moveY;

    // Appliquer le mouvement avec collisions glissantes
    const newPosition = this.tryMove({ x: desiredX, y: desiredY }, world);
    this.position = newPosition;
  }
}

