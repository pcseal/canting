
import { Customer, CustomerState } from './types';

interface DecisionResult {
  targetId: string | null;
  usedBackend: boolean;
}

// 这个函数负责决定帮手该去服务哪位顾客
export const fetchHelperDecision = async (
  customers: Customer[], 
  playerInteractingId: string | null
): Promise<DecisionResult> => {
  
  // 1. 尝试连接真实的 Python 后端 (http://localhost:5000)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 200); // 200ms 超时

    const response = await fetch('http://localhost:5000/get_helper_decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customers, playerInteractingId }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    if (response.ok) {
        const data = await response.json();
        return { targetId: data.targetId, usedBackend: true };
    }
  } catch (error) {
    // 忽略错误，进入兜底
  }

  // =========================================================
  // 2. 前端模拟兜底逻辑 (备用方案)
  // =========================================================
  
  const trashQueue: string[] = [];
  const drinkQueue: string[] = [];
  const foodQueue: string[] = [];

  for (const c of customers) {
    if (c.id === playerInteractingId) continue;

    if (c.state === CustomerState.Finished && c.reqType === 'trash') {
        trashQueue.push(c.id);
    }
    else if (c.state === CustomerState.WaitingDrink && c.reqType === 'drink') {
        drinkQueue.push(c.id);
    }
    else if (c.state === CustomerState.WaitingFood && c.reqType === 'food') {
        foodQueue.push(c.id);
    }
  }

  let targetId = null;
  if (trashQueue.length > 0) targetId = trashQueue[0];
  else if (drinkQueue.length > 0) targetId = drinkQueue[0];
  else if (foodQueue.length > 0) targetId = foodQueue[0];

  return { targetId, usedBackend: false };
};
