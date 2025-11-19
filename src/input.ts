export class InputHandler {
  private keys: Set<string> = new Set();
  private keyCodes: Set<string> = new Set();

  constructor() {
    this.setupKeyboardListeners();
  }

  private setupKeyboardListeners(): void {
    // Écouter les touches pressées
    document.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      
      // Stocker à la fois la touche et le code pour les flèches
      this.keys.add(key);
      this.keyCodes.add(code);
      
      // Empêcher le comportement par défaut pour les touches de jeu
      const gameKeys = [
        'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
        'w', 'a', 's', 'd', 'z', 'q',
        'enter', 'e', 'm'
      ];
      
      const gameCodes = [
        'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
        'keyw', 'keya', 'keys', 'keyd', 'keyz', 'keyq',
        'enter', 'keye', 'keym'
      ];
      
      if (gameKeys.includes(key) || gameCodes.includes(code)) {
        e.preventDefault();
      }
    });

    // Écouter les touches relâchées
    document.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      const code = e.code.toLowerCase();
      this.keys.delete(key);
      this.keyCodes.delete(code);
    });
  }

  // Vérifier si une touche est pressée (par nom ou code)
  isKeyPressed(key: string): boolean {
    const keyLower = key.toLowerCase();
    return this.keys.has(keyLower) || this.keyCodes.has(keyLower);
  }

  // Obtenir les directions de mouvement (style Wolfenstein)
  getMovementInput(): {
    forward: boolean;
    backward: boolean;
    turnLeft: boolean;
    turnRight: boolean;
    strafeLeft: boolean;
    strafeRight: boolean;
  } {
    // Utiliser directement keyCodes pour les flèches (plus fiable)
    const arrowUp = this.keyCodes.has('arrowup') || this.keys.has('arrowup');
    const arrowDown = this.keyCodes.has('arrowdown') || this.keys.has('arrowdown');
    const arrowLeft = this.keyCodes.has('arrowleft') || this.keys.has('arrowleft');
    const arrowRight = this.keyCodes.has('arrowright') || this.keys.has('arrowright');
    
    return {
      // Flèches haut/bas ou W/S pour avancer/reculer
      forward: arrowUp || this.isKeyPressed('w') || this.isKeyPressed('z'),
      backward: arrowDown || this.isKeyPressed('s'),
      // Flèches gauche/droite pour tourner
      turnLeft: arrowLeft,
      turnRight: arrowRight,
      // A/D ou Q/D pour les pas latéraux (strafe)
      strafeLeft: this.isKeyPressed('a') || this.isKeyPressed('q'),
      strafeRight: this.isKeyPressed('d'),
    };
  }

  // Vérifier si le joueur veut ouvrir une porte (Entrée uniquement)
  isOpeningDoor(): boolean {
    return this.isKeyPressed('enter');
  }

  // Vérifier si le joueur veut changer l'affichage de la minimap (M)
  isTogglingMinimap(): boolean {
    return this.isKeyPressed('m');
  }
}

