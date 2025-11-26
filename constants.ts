import { Position, Seat } from './types';

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

export const PLAYER_SPEED = 4; // Pixels per frame
export const HELPER_SPEED = 2.5; // Pixels per frame

export const INTERACTION_RADIUS = 60;

// Timers (in frames, assuming 60fps)
export const DURATION_DRINK_POUR = 180; // 3 seconds
export const DURATION_TRASH_CLEAN = 180; // 3 seconds
export const DURATION_EATING = 300; // 5 seconds
export const DURATION_DRINKING = 300; // 5 seconds
export const DURATION_PATIENCE = 420; // 7 seconds

// Customer Spawn Rate (Base frames)
export const BASE_SPAWN_RATE = 300; // Starts slower
export const MIN_SPAWN_RATE = 100; // Fastest limit

export const MAX_LIVES = 5;

export const SEATS: Seat[] = [
  { id: 1, x: 150, y: 150, isOccupied: false },
  { id: 2, x: 350, y: 150, isOccupied: false },
  { id: 3, x: 550, y: 150, isOccupied: false },
  { id: 4, x: 150, y: 400, isOccupied: false },
  { id: 5, x: 350, y: 400, isOccupied: false },
  { id: 6, x: 550, y: 400, isOccupied: false },
];

export const KITCHEN_POS: Position = { x: 700, y: 300 };
export const TRASH_BIN_POS: Position = { x: 50, y: 500 };
