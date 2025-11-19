// Types de base pour le moteur de jeu

export type Vector2 = {
  x: number;
  y: number;
};

export type RaycastHit = {
  distance: number;
  wallX: number; // Position X sur le mur pour le texture mapping
  side: 'north' | 'south' | 'east' | 'west'; // Côté du mur touché
  type: CellType; // Type de la cellule touchée
  wallColor?: string; // Couleur du mur (si disponible)
  segmentId?: number; // ID du segment touché
};

export type RaycastResult = {
  hits: RaycastHit[]; // Liste des hits (objets transparents + mur final)
};

// Type pour représenter une cellule de la map
// 0 = vide, 1 = mur, 2 = porte fermée, 3 = porte ouverte
// 4 = Zone de sécurité (Clé non activée), 5 = Zone activée
export type CellType = 0 | 1 | 2 | 3 | 4 | 5;
