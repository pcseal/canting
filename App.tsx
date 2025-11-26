
import React, { useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { ChefHat, Code, X, Copy, Check, FileJson } from 'lucide-react';

const BACKEND_CODE = `from flask import Flask, request, jsonify
from flask_cors import CORS
import math

app = Flask(__name__)
CORS(app)  # 允许跨域请求

@app.route('/get_helper_decision', methods=['POST'])
def get_helper_decision():
    data = request.json
    customers = data.get('customers', [])
    player_interacting_id = data.get('playerInteractingId')

    # 优先级队列
    trash_queue = []
    drink_queue = []
    food_queue = []

    for c in customers:
        # 如果玩家正在处理该顾客，帮手应该避开
        if c['id'] == player_interacting_id:
            continue

        state = c.get('state')
        req_type = c.get('reqType')

        # 逻辑：根据状态分类
        # 注意：状态字符串需与前端 types.ts 中定义的一致
        if state == 'FINISHED' and req_type == 'trash':
            trash_queue.append(c)
        elif state == 'DRINK' and req_type == 'drink':
            drink_queue.append(c)
        elif state == 'FOOD' and req_type == 'food':
            food_queue.append(c)

    # 决策优先级：清理垃圾 > 倒饮料 > 上菜
    target_id = None
    
    if trash_queue:
        target_id = trash_queue[0]['id']
    elif drink_queue:
        target_id = drink_queue[0]['id']
    elif food_queue:
        target_id = food_queue[0]['id']

    return jsonify({'targetId': target_id})

if __name__ == '__main__':
    print("Sushi Rush Backend running on port 5000...")
    app.run(port=5000, debug=True)
`;

const App: React.FC = () => {
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(BACKEND_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-4xl w-full space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between bg-neutral-800 p-4 rounded-xl border border-neutral-700 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="bg-orange-500 p-2 rounded-lg">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-neutral-100">寿司餐厅大亨 - Python 教学版</h1>
              <p className="text-xs text-neutral-400">使用 Python 队列控制帮手行为</p>
            </div>
          </div>
          
          <button 
            onClick={() => setShowCode(true)}
            className="flex items-center gap-2 text-sm bg-neutral-700 hover:bg-neutral-600 transition-colors px-3 py-2 rounded-lg border border-neutral-600 text-blue-300"
          >
            <Code className="w-4 h-4" />
            <span>查看 backend.py 源码</span>
          </button>
        </div>

        {/* Game Area */}
        <GameCanvas />

        {/* Instructions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-neutral-800/50 p-4 rounded-lg border border-neutral-700">
            <h3 className="font-bold text-orange-400 mb-2">🎮 玩家操作指南</h3>
            <ul className="space-y-1 text-neutral-300">
              <li><kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">W</kbd> <kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">A</kbd> <kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">S</kbd> <kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">D</kbd> 移动</li>
              <li><kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">空格</kbd> (按一次) : 上菜</li>
              <li><kbd className="bg-neutral-700 px-2 py-0.5 rounded text-white">空格</kbd> (长按3秒) : 倒饮料 / 清理垃圾</li>
            </ul>
          </div>
          <div className="bg-neutral-800/50 p-4 rounded-lg border border-neutral-700">
            <h3 className="font-bold text-blue-400 mb-2">🐍 Python 后端设置</h3>
            <div className="text-xs text-neutral-400 space-y-2">
              <p>为了让学生编写逻辑，请在本地运行 <code>backend.py</code>：</p>
              <div className="bg-black p-2 rounded font-mono text-green-400 border border-neutral-700">
                <div>pip install flask flask-cors</div>
                <div>python backend.py</div>
              </div>
              <p className="text-neutral-500 italic">* 如果未检测到后端，游戏将使用内置模拟逻辑运行。</p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Modal */}
      {showCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="bg-neutral-800 w-full max-w-2xl rounded-xl border border-neutral-700 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between p-4 border-b border-neutral-700 bg-neutral-900">
              <div className="flex items-center gap-2">
                <FileJson className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-neutral-200">backend.py</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 rounded text-xs text-white transition-colors border border-neutral-600"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? '已复制' : '复制全部'}
                </button>
                <button 
                  onClick={() => setShowCode(false)}
                  className="p-1.5 hover:bg-neutral-700 rounded text-neutral-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-auto p-4 bg-[#1e1e1e]">
              <pre className="text-sm font-mono text-gray-300 leading-relaxed whitespace-pre-wrap">
                {BACKEND_CODE}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
