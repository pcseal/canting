
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CustomerState, Customer, Player, Helper, Seat } from '../types';
import { 
  GAME_WIDTH, GAME_HEIGHT, PLAYER_SPEED, HELPER_SPEED, 
  SEATS, BASE_SPAWN_RATE, MIN_SPAWN_RATE, DURATION_DRINK_POUR, DURATION_TRASH_CLEAN, 
  DURATION_EATING, DURATION_DRINKING, DURATION_PATIENCE, INTERACTION_RADIUS, MAX_LIVES
} from '../constants';
import { EntityRenderer } from './EntityRenderer';
import { GameHUD } from './GameHUD';
import { RotateCcw } from 'lucide-react';
import { fetchHelperDecision } from '../api'; // Import the mock API

export const GameCanvas: React.FC = () => {
  // --- Refs for Game Loop State (Mutable for performance) ---
  const requestRef = useRef<number>(0);
  
  // Input State
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  
  // Game Entities State (Refs)
  const seatsRef = useRef<Seat[]>(JSON.parse(JSON.stringify(SEATS)));
  const customersRef = useRef<Customer[]>([]);
  const playerRef = useRef<Player>({ 
    pos: { x: 400, y: 300 }, 
    interactingWithId: null, 
    interactionProgress: 0 
  });
  const helperRef = useRef<Helper>({ 
    pos: { x: 700, y: 300 }, 
    targetCustomerId: null, 
    state: 'IDLE', 
    workTimer: 0 
  });
  const frameCountRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const livesRef = useRef<number>(MAX_LIVES);
  const gameOverRef = useRef<boolean>(false);

  // Helper API polling throttling
  const lastHelperDecisionFrame = useRef<number>(0);

  // --- React State for Rendering ---
  const [renderTrigger, setRenderTrigger] = useState(0);
  const [usingBackend, setUsingBackend] = useState(false);

  // --- Helpers ---
  const getDistance = (p1: {x: number, y: number}, p2: {x: number, y: number}) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  };

  const resetGame = () => {
      seatsRef.current = JSON.parse(JSON.stringify(SEATS));
      customersRef.current = [];
      playerRef.current = { pos: { x: 400, y: 300 }, interactingWithId: null, interactionProgress: 0 };
      helperRef.current = { pos: { x: 700, y: 300 }, targetCustomerId: null, state: 'IDLE', workTimer: 0 };
      frameCountRef.current = 0;
      scoreRef.current = 0;
      livesRef.current = MAX_LIVES;
      gameOverRef.current = false;
      setRenderTrigger(prev => prev + 1);
  };

  const spawnCustomer = () => {
    const availableSeats = seatsRef.current.filter(s => !s.isOccupied);
    if (availableSeats.length === 0) return;

    const seat = availableSeats[Math.floor(Math.random() * availableSeats.length)];
    seat.isOccupied = true;

    const newCustomer: Customer = {
      id: Math.random().toString(36).substr(2, 9),
      seatId: seat.id,
      state: CustomerState.WaitingFood,
      timer: 0,
      maxTimer: DURATION_EATING,
      patienceTimer: DURATION_PATIENCE,
      maxPatience: DURATION_PATIENCE,
      reqType: 'food'
    };
    customersRef.current.push(newCustomer);
  };

  // --- Core Logic ---

  const updatePlayer = () => {
    const player = playerRef.current;
    
    // Movement
    let dx = 0;
    let dy = 0;
    if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= 1;
    if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += 1;
    if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
    if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

    // Normalize diagonal
    if (dx !== 0 || dy !== 0) {
      const length = Math.sqrt(dx*dx + dy*dy);
      dx /= length;
      dy /= length;
    }

    player.pos.x = Math.max(20, Math.min(GAME_WIDTH - 20, player.pos.x + dx * PLAYER_SPEED));
    player.pos.y = Math.max(20, Math.min(GAME_HEIGHT - 20, player.pos.y + dy * PLAYER_SPEED));

    // Interaction
    const spacePressed = keysPressed.current[' '];
    
    if (spacePressed) {
      // Find closest interacting customer
      const closestCustomer = customersRef.current.find(c => {
        const seat = seatsRef.current.find(s => s.id === c.seatId);
        if (!seat) return false;
        return getDistance(player.pos, seat) < INTERACTION_RADIUS;
      });

      if (closestCustomer) {
        // If switching targets or starting fresh
        if (player.interactingWithId !== closestCustomer.id) {
            player.interactingWithId = closestCustomer.id;
            player.interactionProgress = 0;
        }

        // Handle Logic based on type
        if (closestCustomer.state === CustomerState.WaitingFood && closestCustomer.reqType === 'food') {
           // Instant
           closestCustomer.state = CustomerState.Eating;
           closestCustomer.timer = DURATION_EATING;
           closestCustomer.reqType = 'none';
           closestCustomer.patienceTimer = 0; 
           scoreRef.current += 10;
           player.interactingWithId = null; 
        } else if (closestCustomer.state === CustomerState.WaitingDrink && closestCustomer.reqType === 'drink') {
           // Needs 3s hold
           player.interactionProgress += (1 / DURATION_DRINK_POUR) * 100;
           if (player.interactionProgress >= 100) {
             closestCustomer.state = CustomerState.Drinking; 
             closestCustomer.timer = DURATION_DRINKING; 
             closestCustomer.reqType = 'none';
             closestCustomer.patienceTimer = 0;
             scoreRef.current += 20;
             player.interactingWithId = null;
             player.interactionProgress = 0;
           }
        } else if (closestCustomer.state === CustomerState.Finished && closestCustomer.reqType === 'trash') {
           // Needs 3s hold
           player.interactionProgress += (1 / DURATION_TRASH_CLEAN) * 100;
           if (player.interactionProgress >= 100) {
             // Clean up
             const seat = seatsRef.current.find(s => s.id === closestCustomer.seatId);
             if (seat) seat.isOccupied = false;
             closestCustomer.state = CustomerState.Leaving; 
             scoreRef.current += 15;
             player.interactingWithId = null;
             player.interactionProgress = 0;
           }
        }
      } else {
        player.interactingWithId = null;
        player.interactionProgress = 0;
      }
    } else {
      player.interactingWithId = null;
      player.interactionProgress = 0;
    }
  };

  const updateHelper = async () => {
    const helper = helperRef.current;
    
    // Safety check: If player stole the target, reset
    if (helper.targetCustomerId && playerRef.current.interactingWithId === helper.targetCustomerId) {
        helper.targetCustomerId = null;
        helper.state = 'IDLE';
        helper.workTimer = 0;
    }

    // Check if current target is still valid (customer didn't leave)
    let targetCustomer = customersRef.current.find(c => c.id === helper.targetCustomerId);
    if (!targetCustomer || targetCustomer.state === CustomerState.Leaving) {
      helper.targetCustomerId = null;
      helper.state = 'IDLE';
    }

    // --- State Machine ---

    if (helper.state === 'IDLE') {
        // Only poll for new tasks every 10 frames to simulate network lag and save performance
        if (frameCountRef.current - lastHelperDecisionFrame.current > 10) {
            lastHelperDecisionFrame.current = frameCountRef.current;
            
            // CALL THE API
            const { targetId, usedBackend: isConnected } = await fetchHelperDecision(
                customersRef.current, 
                playerRef.current.interactingWithId
            );

            // Update status state (batched by React)
            setUsingBackend(prev => (prev !== isConnected ? isConnected : prev));

            if (targetId) {
                helper.targetCustomerId = targetId;
                helper.state = 'MOVING';
            }
        }
    }

    if (helper.state === 'MOVING') {
      if (helper.targetCustomerId) {
        const target = customersRef.current.find(c => c.id === helper.targetCustomerId);
        if (target) {
          const seat = seatsRef.current.find(s => s.id === target.seatId);
          if (seat) {
            const dist = getDistance(helper.pos, seat);
            if (dist < 10) {
              // Arrived
              helper.state = 'WORKING';
              // Set timer based on task
              if (target.reqType === 'food') helper.workTimer = 0; // Instant
              if (target.reqType === 'drink') helper.workTimer = DURATION_DRINK_POUR;
              if (target.reqType === 'trash') helper.workTimer = DURATION_TRASH_CLEAN;
            } else {
              // Move
              const dx = seat.x - helper.pos.x;
              const dy = seat.y - helper.pos.y;
              const len = Math.sqrt(dx*dx + dy*dy);
              helper.pos.x += (dx / len) * HELPER_SPEED;
              helper.pos.y += (dy / len) * HELPER_SPEED;
            }
          }
        }
      }
    }

    if (helper.state === 'WORKING') {
        const target = customersRef.current.find(c => c.id === helper.targetCustomerId);
        if (target) {
            // Check collision with player again
            if (playerRef.current.interactingWithId === helper.targetCustomerId) {
                helper.state = 'IDLE';
                helper.targetCustomerId = null;
                return;
            }

            // Decrement timer
            if (helper.workTimer > 0) {
                helper.workTimer--;
            } else {
                // Job done - Update Game State directly
                if (target.reqType === 'food') {
                    target.state = CustomerState.Eating;
                    target.timer = DURATION_EATING;
                    target.reqType = 'none';
                    target.patienceTimer = 0;
                    scoreRef.current += 10;
                } else if (target.reqType === 'drink') {
                    target.state = CustomerState.Drinking;
                    target.timer = DURATION_DRINKING;
                    target.reqType = 'none';
                    target.patienceTimer = 0;
                    scoreRef.current += 20;
                } else if (target.reqType === 'trash') {
                    const seat = seatsRef.current.find(s => s.id === target.seatId);
                    if (seat) seat.isOccupied = false;
                    target.state = CustomerState.Leaving;
                    scoreRef.current += 15;
                }
                helper.state = 'IDLE';
                helper.targetCustomerId = null;
            }
        } else {
            helper.state = 'IDLE';
        }
    }
  };

  const updateCustomers = () => {
    // Remove leaving customers
    customersRef.current = customersRef.current.filter(c => c.state !== CustomerState.Leaving);

    customersRef.current.forEach(c => {
      // Patience Logic
      if (c.state === CustomerState.WaitingFood || c.state === CustomerState.WaitingDrink) {
        c.patienceTimer--;
        if (c.patienceTimer <= 0) {
            // Angry leaving
            const seat = seatsRef.current.find(s => s.id === c.seatId);
            if (seat) seat.isOccupied = false;
            c.state = CustomerState.Leaving;
            livesRef.current = Math.max(0, livesRef.current - 1);
            if (livesRef.current <= 0) {
                gameOverRef.current = true;
            }
        }
      }

      // Eating or Drinking Logic
      if (c.state === CustomerState.Eating || c.state === CustomerState.Drinking) {
        c.timer--;
        if (c.timer <= 0) {
          if (c.state === CustomerState.Eating) {
              // Finished eating. 50% chance to want drink, 50% finish/trash
              if (Math.random() > 0.5) {
                c.state = CustomerState.WaitingDrink;
                c.reqType = 'drink';
                c.patienceTimer = DURATION_PATIENCE; // Reset patience for drink wait
              } else {
                // Chance for trash
                if (Math.random() > 0.4) { // 60% trash
                    c.state = CustomerState.Finished;
                    c.reqType = 'trash';
                } else {
                    // Clean leave
                    const seat = seatsRef.current.find(s => s.id === c.seatId);
                    if (seat) seat.isOccupied = false;
                    c.state = CustomerState.Leaving;
                    scoreRef.current += 5; // Small bonus for clean eater
                }
              }
          } else if (c.state === CustomerState.Drinking) {
             // Finished drinking.
             if (Math.random() > 0.4) { // 60% trash
                 c.state = CustomerState.Finished;
                 c.reqType = 'trash';
             } else {
                 // Clean leave
                 const seat = seatsRef.current.find(s => s.id === c.seatId);
                 if (seat) seat.isOccupied = false;
                 c.state = CustomerState.Leaving;
                 scoreRef.current += 5;
             }
          }
        }
      }
    });
  };

  const gameLoop = useCallback((time: number) => {
    if (gameOverRef.current) {
        setRenderTrigger(prev => prev + 1); // Ensure Game Over screen shows
        return;
    }

    frameCountRef.current++;

    // Dynamic Spawn Logic
    const dynamicRate = Math.max(MIN_SPAWN_RATE, BASE_SPAWN_RATE - Math.floor(scoreRef.current / 50) * 10);
    
    if (frameCountRef.current % dynamicRate === 0) {
      spawnCustomer();
    }

    updatePlayer();
    updateHelper(); // Now async, but we don't await it to block the loop
    updateCustomers();

    // Trigger Render
    setRenderTrigger(prev => prev + 1);
    requestRef.current = requestAnimationFrame(gameLoop);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.key.toLowerCase()] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.key.toLowerCase()] = false; };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    requestRef.current = requestAnimationFrame(gameLoop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameLoop]);

  return (
    <div 
      className="relative bg-neutral-800 rounded-xl overflow-hidden shadow-2xl border-4 border-neutral-700"
      style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
    >
      {/* Background Floor Pattern */}
      <div className="absolute inset-0 opacity-10" 
           style={{ backgroundImage: 'radial-gradient(#444 2px, transparent 2px)', backgroundSize: '20px 20px' }}>
      </div>

      {/* HUD */}
      <GameHUD score={scoreRef.current} lives={livesRef.current} usingBackend={usingBackend} />

      {/* Render Entities */}
      {seatsRef.current.map(seat => (
         <div 
            key={seat.id} 
            className="absolute w-24 h-24 border-4 border-neutral-600 rounded-2xl bg-neutral-700/50 transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{ left: seat.x, top: seat.y }}
         >
           <div className="text-neutral-600 font-bold text-xs mt-16">{seat.id}号桌</div>
         </div>
      ))}

      {customersRef.current.map(customer => {
        const seat = seatsRef.current.find(s => s.id === customer.seatId);
        if (!seat) return null;
        return <EntityRenderer key={customer.id} type="customer" data={customer} pos={{x: seat.x, y: seat.y}} />;
      })}

      <EntityRenderer type="player" data={playerRef.current} pos={playerRef.current.pos} />
      <EntityRenderer type="helper" data={helperRef.current} pos={helperRef.current.pos} />

      {/* Game Over Overlay */}
      {gameOverRef.current && (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center">
            <h2 className="text-5xl font-bold text-red-500 mb-4">游戏结束</h2>
            <p className="text-2xl text-white mb-8">最终得分: {scoreRef.current}</p>
            <button 
                onClick={resetGame}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-bold transition-colors"
            >
                <RotateCcw className="w-5 h-5" />
                重新开始
            </button>
        </div>
      )}

    </div>
  );
};
