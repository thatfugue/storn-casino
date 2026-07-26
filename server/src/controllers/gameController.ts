import { Request, Response } from 'express';
import { prisma } from '../db';
import { 
  generateMinesGrid, 
  calculateMinesMultiplier 
} from '../services/minesEngine';
import { emitLiveFeedUpdate } from '../services/chatService';
import { getVipInfo } from '../utils/vip';

export const getActiveMines = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const session = await prisma.minesSession.findUnique({ where: { userId } });
    if (!session || session.status !== 'active') {
      res.json(null);
      return;
    }
    
    res.json({
      sessionId: session.id,
      betAmount: session.betAmount,
      minesCount: session.minesCount,
      multiplier: session.multiplier,
      status: session.status,
      revealed: session.revealed
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const startMines = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { betAmount, minesCount, clientSeed } = req.body;

    const MAX_BET = 100_000_000;
    if (!userId || typeof betAmount !== 'number' || isNaN(betAmount) || betAmount <= 0 || betAmount % 1 !== 0 || !minesCount || minesCount < 1 || minesCount > 24) {
      res.status(400).json({ error: 'Invalid parameters. Bet must be a positive integer.' });
      return;
    }

    if (betAmount > MAX_BET) {
      res.status(400).json({ error: `Maximum bet limit is $${MAX_BET.toLocaleString()}.` });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.balance < betAmount) {
      res.status(400).json({ error: 'Insufficient balance.' });
      return;
    }

    if (user.status === 'RESTRICTED') {
      res.status(403).json({ error: 'Your account is restricted from playing games.' });
      return;
    }

    const existingSession = await prisma.minesSession.findUnique({ where: { userId } });
    if (existingSession) {
      res.status(400).json({ error: 'You already have an active game.' });
      return;
    }

    const oldVipTier = getVipInfo(user.totalWagered, user.vipLevelOverride).currentTier;
    const newTotalWagered = user.totalWagered + betAmount;
    const newVipTier = getVipInfo(newTotalWagered, user.vipLevelOverride).currentTier;

    const { serverSeed, clientSeed: usedClientSeed, grid } = generateMinesGrid(minesCount, clientSeed);

    const session = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { 
          balance: { decrement: betAmount },
          totalWagered: { increment: betAmount },
        }
      });

      if (oldVipTier.name !== newVipTier.name && !user.vipLevelOverride) {
        await tx.notification.create({
          data: {
            userId,
            title: 'VIP Level Up! 🎉',
            message: `Congratulations! You have reached ${newVipTier.name} tier. Enjoy your new benefits!`,
            type: 'SUCCESS'
          }
        });
      }

      return await tx.minesSession.create({
        data: {
          userId,
          betAmount,
          minesCount,
          status: 'active',
          grid,
          serverSeed,
          clientSeed: usedClientSeed,
        }
      });
    }, { timeout: 15000 });

    res.json({
      sessionId: session.id,
      multiplier: session.multiplier,
      status: session.status,
      minesCount: session.minesCount,
      revealed: session.revealed
    });
  } catch (error) {
    console.error('Mines start error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const revealMines = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { sessionId, tileIndex } = req.body;
    
    await prisma.$transaction(async (tx) => {
      const session = await tx.minesSession.findUnique({ where: { id: sessionId } });

      if (!session || session.status !== 'active' || session.userId !== userId) {
        res.status(400).json({ error: 'Invalid or expired session.' });
        return;
      }

      if (session.revealed.includes(tileIndex)) {
        res.status(400).json({ error: 'Tile already revealed.' });
        return;
      }

      const tileType = session.grid[tileIndex];

      if (tileType === 'mine') {
        const newHistory = await tx.gameHistory.create({
          data: {
            userId: session.userId,
            game: 'Mines',
            betAmount: session.betAmount,
            payout: 0,
            multiplier: 0,
            isWin: false,
            serverSeed: session.serverSeed,
            clientSeed: session.clientSeed,
            nonce: session.revealed.length + 1
          },
          include: { user: { select: { username: true, isAnonymous: true, id: true, vipLevelOverride: true, totalWagered: true, medals: true } } }
        });

        emitLiveFeedUpdate({
          id: newHistory.id,
          game: newHistory.game,
          userId: newHistory.user.id,
          username: newHistory.user.username,
          isAnonymous: newHistory.user.isAnonymous,
          betAmount: newHistory.betAmount,
          multiplier: newHistory.multiplier,
          payout: newHistory.payout,
          isWin: newHistory.isWin,
          createdAt: newHistory.createdAt
        });

        await tx.minesSession.delete({ where: { id: sessionId } });
        res.json({ status: 'busted', grid: session.grid });
        return;
      }

      const newRevealed = [...session.revealed, tileIndex];
      const newMultiplier = calculateMinesMultiplier(session.minesCount, newRevealed.length, session.betAmount);

      await tx.minesSession.update({
        where: { id: sessionId },
        data: {
          revealed: newRevealed,
          multiplier: newMultiplier
        }
      });

      res.json({
        status: 'active',
        revealed: newRevealed,
        multiplier: newMultiplier
      });
    }, { timeout: 15000 });

  } catch (error: any) {
    console.error('Mines reveal error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};

export const cashoutMines = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { sessionId } = req.body;
    
    let payoutAmount = 0;
    let finalMultiplier = 0;
    let finalGrid: string[] = [];

    await prisma.$transaction(async (tx) => {
      const session = await tx.minesSession.findUnique({ where: { id: sessionId } });

      if (!session || session.status !== 'active' || session.userId !== userId) {
        throw new Error('Invalid or expired session.');
      }

      if (session.revealed.length === 0) {
        throw new Error('Cannot cashout before revealing any tile.');
      }

      const payout = Math.floor(session.betAmount * session.multiplier);
      payoutAmount = payout;
      finalMultiplier = session.multiplier;
      finalGrid = session.grid;

      await tx.user.update({
        where: { id: session.userId },
        data: { balance: { increment: payout } }
      });

      const newHistory = await tx.gameHistory.create({
        data: {
          userId: session.userId,
          game: 'Mines',
          betAmount: session.betAmount,
          payout,
          multiplier: session.multiplier,
          isWin: true,
          serverSeed: session.serverSeed,
          clientSeed: session.clientSeed,
          nonce: session.revealed.length
        },
        include: { user: { select: { username: true, isAnonymous: true, id: true, vipLevelOverride: true, totalWagered: true, medals: true } } }
      });

      emitLiveFeedUpdate({
        id: newHistory.id,
        game: newHistory.game,
        userId: newHistory.user.id,
        username: newHistory.user.username,
        isAnonymous: newHistory.user.isAnonymous,
        betAmount: newHistory.betAmount,
        multiplier: newHistory.multiplier,
        payout: newHistory.payout,
        isWin: newHistory.isWin,
        createdAt: newHistory.createdAt
      });

      await tx.minesSession.delete({ where: { id: sessionId } });
    }, { timeout: 15000 }); 

    const updatedUser = await prisma.user.findUnique({ where: { id: userId } });

    res.json({
      status: 'cashed_out',
      payout: payoutAmount,
      multiplier: finalMultiplier,
      grid: finalGrid,
      newBalance: updatedUser?.balance
    });

  } catch (error: any) {
    if (error.message === 'Invalid or expired session.' || error.message === 'Cannot cashout before revealing any tile.') {
      res.status(400).json({ error: error.message });
      return;
    }
    console.error('Mines cashout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getGameHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const history = await prisma.gameHistory.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        user: { select: { username: true, isAnonymous: true } }
      }
    });
    
    const mapped = history.map(h => ({
      ...h,
      user: {
        ...h.user,
        username: h.user.isAnonymous ? 'Anonymous' : h.user.username
      }
    }));
    
    res.json(mapped);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getLiveFeed = async (req: Request, res: Response): Promise<void> => {
  try {
    const feed = await prisma.gameHistory.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        user: { select: { username: true, isAnonymous: true, id: true, vipLevelOverride: true, totalWagered: true, medals: true } }
      }
    });

    const mapped = feed.map(h => ({
      id: h.id,
      game: h.game,
      userId: h.user.id,
      username: h.user.username,
      isAnonymous: h.user.isAnonymous,
      betAmount: h.betAmount,
      multiplier: h.multiplier,
      payout: h.payout,
      isWin: h.isWin,
      createdAt: h.createdAt
    }));

    res.json(mapped);
  } catch (error) {
    console.error("Live feed error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
