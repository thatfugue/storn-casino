import crypto from 'crypto';

export const factorial = (n: number): number => {
  if (n <= 1) return 1;
  return n * factorial(n - 1);
};

export const combination = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  return factorial(n) / (factorial(k) * factorial(n - k));
};

export const calculateMinesMultiplier = (mines: number, hits: number, betAmount: number = 0): number => {
  const totalTiles = 25;
  const houseEdge = 0.30;

  if (hits === 0) return 1.0;

  let prob = 1;
  for (let i = 0; i < hits; i++) {
    prob *= (totalTiles - mines - i) / (totalTiles - i);
  }

  const rawMultiplier = 1 / prob;
  
  const profit = rawMultiplier - 1;
  const finalMultiplier = 1 + (profit * (1 - houseEdge));

  return Number(finalMultiplier.toFixed(4));
};

export const generateMinesGrid = (
  minesCount: number, 
  clientSeed: string = 'default'
) => {
  const serverSeed = crypto.randomBytes(16).toString('hex');
  let currentHash = crypto.createHmac('sha256', serverSeed).update(clientSeed).digest('hex');

  const grid: ('safe' | 'mine')[] = Array(25).fill('safe');
  const mineIndices = new Set<number>();

  let hashOffset = 0;
  let iterations = 0;

  while (mineIndices.size < minesCount) {
    if (hashOffset >= currentHash.length - 2) {
      currentHash = crypto.createHash('sha256').update(currentHash).digest('hex');
      hashOffset = 0;
    }
    
    iterations++;
    if (iterations > 1000) break;

    const hexSlice = currentHash.substring(hashOffset, hashOffset + 2);
    const num = parseInt(hexSlice, 16);
    
    if (num < 250) {
      const tile = num % 25;
      if (!mineIndices.has(tile)) {
        mineIndices.add(tile);
        grid[tile] = 'mine';
      }
    }
    hashOffset += 2;
  }

  return { serverSeed, clientSeed, grid };
};
