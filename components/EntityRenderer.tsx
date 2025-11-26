import React from 'react';
import { ChefHat, Bot, User, Utensils, Beer, Trash2, Clock, Coffee } from 'lucide-react';
import { Customer, Player, Helper, Position, CustomerState } from '../types';

interface EntityRendererProps {
  type: 'player' | 'helper' | 'customer';
  data: Player | Helper | Customer;
  pos: Position;
}

export const EntityRenderer: React.FC<EntityRendererProps> = ({ type, data, pos }) => {
  
  if (type === 'player') {
    const player = data as Player;
    return (
      <div 
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center transition-transform duration-75"
        style={{ left: pos.x, top: pos.y, zIndex: 20 }}
      >
        <div className="relative">
          <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-orange-300">
            <ChefHat className="text-white w-7 h-7" />
          </div>
          {player.interactingWithId && (
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-16 h-2 bg-neutral-900 rounded-full overflow-hidden border border-white/20">
              <div 
                className="h-full bg-yellow-400 transition-all duration-75" 
                style={{ width: `${player.interactionProgress}%` }}
              />
            </div>
          )}
        </div>
        <span className="text-xs font-bold text-orange-400 mt-1 bg-black/50 px-2 rounded">玩家</span>
      </div>
    );
  }

  if (type === 'helper') {
    const helper = data as Helper;
    return (
      <div 
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center transition-transform duration-75"
        style={{ left: pos.x, top: pos.y, zIndex: 20 }}
      >
        <div className="relative">
            <div className={`w-12 h-12 ${helper.state === 'WORKING' ? 'bg-blue-600 animate-pulse' : 'bg-blue-500'} rounded-full flex items-center justify-center shadow-lg border-2 border-blue-300`}>
                <Bot className="text-white w-7 h-7" />
            </div>
            {helper.state === 'WORKING' && (
                <div className="absolute -top-4 right-0 bg-blue-600 p-1 rounded-full border border-white/20">
                    <Clock className="w-3 h-3 text-white animate-spin" />
                </div>
            )}
        </div>
        <span className="text-xs font-bold text-blue-400 mt-1 bg-black/50 px-2 rounded">帮手</span>
      </div>
    );
  }

  if (type === 'customer') {
    const customer = data as Customer;
    
    // Determine Bubble Icon
    let BubbleIcon = null;
    let bubbleColor = "bg-white";
    
    if (customer.state === CustomerState.WaitingFood) {
        BubbleIcon = Utensils;
        bubbleColor = "bg-red-500";
    } else if (customer.state === CustomerState.WaitingDrink) {
        BubbleIcon = Beer;
        bubbleColor = "bg-yellow-500";
    } else if (customer.state === CustomerState.Finished && customer.reqType === 'trash') {
        BubbleIcon = Trash2;
        bubbleColor = "bg-neutral-600";
    }

    const isConsuming = customer.state === CustomerState.Eating || customer.state === CustomerState.Drinking;
    const isWaiting = customer.state === CustomerState.WaitingFood || customer.state === CustomerState.WaitingDrink;

    return (
      <div 
        className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        style={{ left: pos.x, top: pos.y - 20, zIndex: 10 }}
      >
        <div className="relative">
           {/* Customer Avatar */}
           <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 border-white/20 shadow-sm ${isConsuming ? 'bg-green-600' : 'bg-neutral-500'}`}>
             {customer.state === CustomerState.Drinking ? <Coffee className="text-white w-6 h-6" /> : <User className="text-white w-6 h-6" />}
           </div>

           {/* Request Bubble */}
           {BubbleIcon && (
             <div className={`absolute -top-8 left-1/2 -translate-x-1/2 w-8 h-8 ${bubbleColor} rounded-lg flex items-center justify-center animate-bounce shadow-md border-2 border-white`}>
               <BubbleIcon className="text-white w-4 h-4" />
             </div>
           )}

           {/* Progress Bar (Eating/Drinking) */}
           {isConsuming && (
             <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-green-400" 
                    style={{ width: `${(customer.timer / customer.maxTimer) * 100}%` }} 
                />
             </div>
           )}

           {/* Patience Bar (Waiting) */}
           {isWaiting && (
             <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-neutral-800 rounded-full overflow-hidden border border-white/20">
                <div 
                    className={`h-full ${customer.patienceTimer < customer.maxPatience * 0.3 ? 'bg-red-500 animate-pulse' : 'bg-orange-400'}`}
                    style={{ width: `${(customer.patienceTimer / customer.maxPatience) * 100}%` }} 
                />
             </div>
           )}
        </div>
      </div>
    );
  }

  return null;
};
