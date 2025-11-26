export enum CustomerState {
  Seated = 'SEATED',       // Just arrived
  WaitingFood = 'FOOD',    // Needs serving (Instant)
  Eating = 'EATING',       // Consuming food
  WaitingDrink = 'DRINK',  // Needs drink (3s)
  Drinking = 'DRINKING',   // Consuming drink
  Finished = 'FINISHED',   // Done, leaves trash
  Leaving = 'LEAVING'      // Cleaned up, seat becomes free
}

export enum EntityType {
  Player = 'PLAYER',
  Helper = 'HELPER',
  Customer = 'CUSTOMER'
}

export interface Position {
  x: number;
  y: number;
}

export interface Seat {
  id: number;
  x: number;
  y: number;
  isOccupied: boolean;
}

export interface Customer {
  id: string;
  seatId: number;
  state: CustomerState;
  timer: number; // For eating or drinking
  maxTimer: number;
  patienceTimer: number; // For waiting patience
  maxPatience: number;
  reqType: 'none' | 'food' | 'drink' | 'trash';
}

export interface Player {
  pos: Position;
  interactingWithId: string | null;
  interactionProgress: number; // 0 to 100
}

export interface Helper {
  pos: Position;
  targetCustomerId: string | null;
  state: 'IDLE' | 'MOVING' | 'WORKING';
  workTimer: number; // in seconds
}

export interface GameState {
  score: number;
  lives: number;
  gameOver: boolean;
}
