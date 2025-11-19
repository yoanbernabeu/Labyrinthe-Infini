import './style.css';
import { Player } from './player';
import { WorldManager } from './world';
import { Renderer } from './renderer';
import { InputHandler } from './input';

// Résolution interne du rendu (style rétro)
const RENDER_WIDTH = 640;
const RENDER_HEIGHT = 360;

// Initialisation du canvas
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
canvas.width = RENDER_WIDTH;
canvas.height = RENDER_HEIGHT;

// Initialisation des systèmes de jeu
let world = new WorldManager();
// Position de départ : le joueur commence dans le premier segment (Y=0 à 16)
// L'entrée est à (8, 14), donc on place le joueur juste devant
let player = new Player(8.5, 14.5); 
const renderer = new Renderer(canvas);
const inputHandler = new InputHandler();

// États du jeu
enum GameState {
  StartScreen,
  Playing,
  GameOver
}

let gameState: GameState = GameState.StartScreen;
let zoneActivatedTime: number = 0; // Temps où la zone a été activée
let currentLevelId: number = 0; // ID du niveau actuel pour détecter les changements
let score: number = 0; // Nombre de niveaux complétés
const TIMER_DURATION = 60; // 60 secondes

// État pour éviter le spam de la touche Ouvrir
let wasOpeningDoor = false;
let wasTogglingMinimap = false;
let wasStartingGame = false;
let wasRestarting = false;

// Message système
let message = "";
let messageTimer = 0;

// Boucle de jeu principale
let lastTime = 0;

function gameLoop(currentTime: number) {
  const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.1); // Limiter à 0.1s max
  lastTime = currentTime;

  const ctx = canvas.getContext('2d')!;

  // Gérer l'écran de démarrage
  if (gameState === GameState.StartScreen) {
    renderStartScreen(ctx, currentTime);
    
    // Détecter l'appui sur une touche pour commencer
    const anyKey = inputHandler.isKeyPressed(' ') || 
                   inputHandler.isKeyPressed('enter') ||
                   inputHandler.getMovementInput().forward ||
                   inputHandler.getMovementInput().backward;
    
    if (anyKey && !wasStartingGame) {
      gameState = GameState.Playing;
      wasStartingGame = true;
    }
    wasStartingGame = anyKey;
    
    requestAnimationFrame(gameLoop);
    return;
  }

  // Gérer le game over
  if (gameState === GameState.GameOver) {
    renderGameOver(ctx, currentTime);
    
    // Détecter l'appui sur une touche pour rejouer
    const anyKey = inputHandler.isKeyPressed(' ') || 
                   inputHandler.isKeyPressed('enter') ||
                   inputHandler.getMovementInput().forward ||
                   inputHandler.getMovementInput().backward;
    
    if (anyKey && !wasRestarting) {
      restartGame();
      wasRestarting = true;
    }
    wasRestarting = anyKey;
    
    requestAnimationFrame(gameLoop);
    return;
  }

  // Récupérer les inputs
  const movement = inputHandler.getMovementInput();
  const isOpeningDoor = inputHandler.isOpeningDoor();
  const isTogglingMinimap = inputHandler.isTogglingMinimap();

  // Mettre à jour le joueur
  player.update(
    movement.forward,
    movement.backward,
    movement.turnLeft,
    movement.turnRight,
    movement.strafeLeft,
    movement.strafeRight,
    deltaTime,
    world
  );

  // Vérifier si le joueur a changé de segment et verrouiller la porte derrière lui
  world.checkPlayerSegmentTransition(player.position.x, player.position.y);

  // Détecter le changement de niveau et réinitialiser le timer
  const currentSegment = world.getSegmentAt(player.position.x, player.position.y);
  if (currentSegment && currentSegment.id !== currentLevelId) {
    // Nouveau niveau détecté !
    if (currentLevelId > 0) {
      // Si on était déjà dans un niveau, on a complété le précédent
      score = currentSegment.id; // Le score = nombre de niveaux complétés
    }
    currentLevelId = currentSegment.id;
    zoneActivatedTime = 0; // Réinitialiser le timer
    player.hasKey = false; // Réinitialiser l'accès
    message = `NIVEAU ${currentSegment.id + 1} - Trouvez la zone de sécurité !`;
    messageTimer = 3.0;
  }

  // Vérifier si le joueur marche sur une zone de sécurité
  const zoneActivation = world.activateZone(player.position.x, player.position.y);
  if (zoneActivation.success) {
    player.hasKey = true;
    zoneActivatedTime = currentTime / 1000; // Enregistrer le temps d'activation
    message = zoneActivation.message;
    messageTimer = 3.0;
  }

  // Vérifier le timer (60 secondes après activation)
  if (zoneActivatedTime > 0) {
    const elapsed = (currentTime / 1000) - zoneActivatedTime;
    const remaining = TIMER_DURATION - elapsed;
    
    if (remaining <= 0) {
      gameState = GameState.GameOver;
    }
  }

  // Calculer la case devant le joueur pour l'interaction
  const interactionDist = 1.0;
  const interactX = player.position.x + Math.sin(player.angle) * interactionDist;
  const interactY = player.position.y - Math.cos(player.angle) * interactionDist;

  // Gérer l'ouverture des portes (une seule fois par appui)
  if (isOpeningDoor && !wasOpeningDoor) {
    const result = world.openDoor(interactX, interactY, player.hasKey);
    if (result.success) {
      player.hasKey = false; // Consommer la clé
      message = result.message;
      messageTimer = 2.0;
    } else if (result.message) {
        message = result.message;
        messageTimer = 2.0;
    }
  }
  wasOpeningDoor = isOpeningDoor;

  // Gérer le toggle minimap
  if (isTogglingMinimap && !wasTogglingMinimap) {
    renderer.toggleMinimap();
  }
  wasTogglingMinimap = isTogglingMinimap;

  // Rendu avec raycasting
  renderer.render(player, world);

  // Affichage des informations de debug
  ctx.fillStyle = '#fff';
  ctx.font = '12px monospace';
  ctx.fillText(`FPS: ${Math.round(1 / deltaTime)}`, 10, 20);
  ctx.fillText(`Pos: (${player.position.x.toFixed(2)}, ${player.position.y.toFixed(2)})`, 10, 35);
  ctx.fillText(`Angle: ${(player.angle * 180 / Math.PI).toFixed(1)}°`, 10, 50);
  
  // Afficher le niveau courant (réutiliser currentSegment déclaré plus haut)
  if (currentSegment) {
    ctx.fillStyle = '#ffaa00';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`NIVEAU ${currentSegment.id + 1}`, RENDER_WIDTH - 120, 30);
  }

  // Afficher si le joueur a la clé
  if (player.hasKey) {
    ctx.fillStyle = '#00FF00';
    ctx.font = '20px monospace';
    ctx.fillText("ACCES OK", RENDER_WIDTH - 120, 60);
  }
  
  // Afficher les messages temporaires
  if (messageTimer > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px monospace';
    const textWidth = ctx.measureText(message).width;
    ctx.fillText(message, (RENDER_WIDTH - textWidth) / 2, RENDER_HEIGHT / 2 - 50);
    messageTimer -= deltaTime;
    if (messageTimer < 0) message = "";
  }

  // Message d'interaction si devant une porte
  if (world.isDoor(interactX, interactY)) {
     ctx.fillStyle = '#00ffff';
     ctx.font = '16px monospace';
     const text = "Appuyez sur Entrée pour ouvrir";
     const textWidth = ctx.measureText(text).width;
     ctx.fillText(text, (RENDER_WIDTH - textWidth) / 2, RENDER_HEIGHT / 2 + 20);
  }

  // Instructions de contrôle (style Wolfenstein 3D)
  ctx.fillStyle = '#ffff00';
  ctx.font = '14px monospace';
  ctx.fillText('Flèches : Mouvement | A/D : Pas | Entrée : Ouvrir | M : Map (TRICHE)', 10, RENDER_HEIGHT - 20);

  // Afficher le timer si la zone est activée
  if (zoneActivatedTime > 0) {
    const elapsed = (currentTime / 1000) - zoneActivatedTime;
    const remaining = Math.max(0, TIMER_DURATION - elapsed);
    ctx.fillStyle = remaining < 10 ? '#ff0000' : '#ffff00';
    ctx.font = '24px monospace';
    ctx.fillText(`TEMPS: ${Math.floor(remaining)}s`, RENDER_WIDTH / 2 - 60, 50);
  }

  requestAnimationFrame(gameLoop);
}

function renderStartScreen(ctx: CanvasRenderingContext2D, currentTime: number): void {
  // Fond avec effet de scanlines
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, RENDER_WIDTH, RENDER_HEIGHT);
  
  // Effet de scanlines subtil
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let i = 0; i < RENDER_HEIGHT; i += 2) {
    ctx.fillRect(0, i, RENDER_WIDTH, 1);
  }

  // Bordure double avec effet
  ctx.strokeStyle = '#ffaa00';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, RENDER_WIDTH - 24, RENDER_HEIGHT - 24);
  ctx.strokeStyle = '#ff8800';
  ctx.lineWidth = 1;
  ctx.strokeRect(15, 15, RENDER_WIDTH - 30, RENDER_HEIGHT - 30);

  ctx.textAlign = 'center';
  
  // Titre avec effet de brillance animé
  const glow = Math.sin(currentTime / 200) * 0.3 + 0.7;
  ctx.fillStyle = '#000';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('LABYRINTHE INFINI', RENDER_WIDTH / 2 + 3, 55);
  ctx.fillStyle = `rgba(255, 170, 0, ${glow})`;
  ctx.fillText('LABYRINTHE INFINI', RENDER_WIDTH / 2, 52);

  // Ligne décorative sous le titre
  ctx.strokeStyle = '#ffaa00';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(RENDER_WIDTH / 2 - 150, 65);
  ctx.lineTo(RENDER_WIDTH / 2 + 150, 65);
  ctx.stroke();

  // Règles simplifiées dans une boîte stylisée
  const boxY = 85;
  const boxHeight = 140;
  
  // Fond de la boîte avec transparence
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(RENDER_WIDTH / 2 - 280, boxY, 560, boxHeight);
  ctx.strokeStyle = '#ffaa00';
  ctx.lineWidth = 2;
  ctx.strokeRect(RENDER_WIDTH / 2 - 280, boxY, 560, boxHeight);

  // Titre de la section
  ctx.fillStyle = '#ffaa00';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('REGLES', RENDER_WIDTH / 2, boxY + 25);

  // Règles simplifiées
  ctx.fillStyle = '#fff';
  ctx.font = '14px monospace';
  
  const rules = [
    'Trouvez la zone jaune et marchez dessus',
    'Vous avez 60 secondes pour trouver la porte',
    'Le temps débute après activation de la zone'
  ];

  let y = boxY + 50;
  for (const rule of rules) {
    ctx.fillText(rule, RENDER_WIDTH / 2, y);
    y += 22;
  }

  // Section TRICHE
  ctx.fillStyle = '#ff0000';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('⚠ M = MAP (TRICHE) ⚠', RENDER_WIDTH / 2, y + 10);

  // Contrôles simplifiés
  y = boxY + boxHeight + 25;
  ctx.fillStyle = '#ffaa00';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('CONTROLES', RENDER_WIDTH / 2, y);
  
  ctx.fillStyle = '#fff';
  ctx.font = '13px monospace';
  ctx.fillText('Flèches : Mouvement | A/D : Pas | Entrée : Porte', RENDER_WIDTH / 2, y + 22);

  // Message de démarrage avec effet clignotant amélioré
  const blink = Math.floor(currentTime / 500) % 2;
  if (blink) {
    ctx.fillStyle = '#ffaa00';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('>>> Appuyez sur une touche <<<', RENDER_WIDTH / 2, RENDER_HEIGHT - 20);
  }
  
  ctx.textAlign = 'left';
}

function renderGameOver(ctx: CanvasRenderingContext2D, currentTime: number): void {
  // Fond noir avec effet
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, RENDER_WIDTH, RENDER_HEIGHT);

  // Bordure rouge
  ctx.strokeStyle = '#ff0000';
  ctx.lineWidth = 3;
  ctx.strokeRect(15, 15, RENDER_WIDTH - 30, RENDER_HEIGHT - 30);

  ctx.textAlign = 'center';

  // Game Over
  ctx.fillStyle = '#000';
  ctx.font = 'bold 40px monospace';
  ctx.fillText('GAME OVER', RENDER_WIDTH / 2 + 2, RENDER_HEIGHT / 2 - 60);
  ctx.fillStyle = '#ff0000';
  ctx.fillText('GAME OVER', RENDER_WIDTH / 2, RENDER_HEIGHT / 2 - 62);

  // Message
  ctx.fillStyle = '#fff';
  ctx.font = '18px monospace';
  ctx.fillText('Temps écoulé !', RENDER_WIDTH / 2, RENDER_HEIGHT / 2 - 25);

  // Score
  ctx.fillStyle = '#ffaa00';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`SCORE: ${score} niveau${score > 1 ? 'x' : ''} complété${score > 1 ? 's' : ''}`, RENDER_WIDTH / 2, RENDER_HEIGHT / 2 + 20);

  // Bouton Rejouer avec effet clignotant
  const blink = Math.floor(currentTime / 500) % 2;
  if (blink) {
    ctx.fillStyle = '#ffaa00';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Appuyez sur une touche pour REJOUER', RENDER_WIDTH / 2, RENDER_HEIGHT / 2 + 60);
  }
  
  ctx.textAlign = 'left';
}

function restartGame(): void {
  // Réinitialiser tous les états
  gameState = GameState.Playing;
  zoneActivatedTime = 0;
  currentLevelId = 0;
  score = 0;
  message = "";
  messageTimer = 0;
  wasRestarting = false;
  wasStartingGame = false;
  
  // Recréer le monde et le joueur
  world = new WorldManager();
  player = new Player(8.5, 14.5);
}

// Démarrer la boucle de jeu
requestAnimationFrame(gameLoop);

