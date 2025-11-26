
import React from 'react';
import { DollarSign, Heart, Circle } from 'lucide-react';

interface GameHUDProps {
  score: number;
  lives?: number;
  usingBackend: boolean;
}

export const GameHUD: React.FC<GameHUDProps> = ({ score, lives = 5, usingBackend }) => {
  return (
    <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-30">
      
      {/* Stats Area */}
      <div className="flex gap-4 items-start">
        {/* Score */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-lg text-white font-mono text-xl flex items-center shadow-lg">
            <DollarSign className="w-5 h-5 text-green-400 mr-2" />
            <span>{score.toFixed(0)}</span>
        </div>

        {/* Lives */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-lg text-white font-mono text-xl flex items-center shadow-lg">
            {Array.from({ length: 5 }).map((_, i) => (
                <Heart 
                    key={i} 
                    className={`w-5 h-5 mx-0.5 ${i < lives ? 'text-red-500 fill-red-500' : 'text-neutral-600'}`} 
                />
            ))}
        </div>
      </div>

      {/* Connection Status & Legend */}
      <div className="flex flex-col items-end gap-2">
        
        {/* Connection Status Badge */}
        <div className={`px-3 py-1.5 rounded-full backdrop-blur-md border shadow-lg flex items-center gap-2 transition-colors duration-500 ${
            usingBackend 
            ? 'bg-green-500/20 border-green-500/40 text-green-300' 
            : 'bg-neutral-800/80 border-neutral-600 text-neutral-400'
        }`}>
            <div className="relative">
                <Circle className={`w-3 h-3 ${usingBackend ? 'fill-green-400 text-green-400' : 'fill-neutral-500 text-neutral-500'}`} />
                {usingBackend && <div className="absolute inset-0 bg-green-400 rounded-full animate-ping opacity-75"></div>}
            </div>
            <span className="text-xs font-bold uppercase tracking-wide">
                {usingBackend ? 'Python 后端已连接' : '浏览器模拟模式'}
            </span>
        </div>

        {/* Legend for quick reference */}
        <div className="bg-black/40 backdrop-blur-sm p-2 rounded-lg border border-white/10 text-[10px] text-white/70 space-y-1">
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-red-500"></span> 需上菜 (按一次空格)</div>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> 需饮料 (长按3秒)</div>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-neutral-500"></span> 清理垃圾 (长按3秒)</div>
            <div className="flex items-center gap-2"><span className="w-16 h-1 rounded-full bg-orange-400"></span> 顾客耐心 (耗尽扣血)</div>
        </div>
      </div>
    </div>
  );
};
