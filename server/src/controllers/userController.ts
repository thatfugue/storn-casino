import { Request, Response } from 'express';
import { prisma } from '../db';
import { getVipInfo } from '../utils/vip';

export const getUserHistory = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  try {
    const history = await prisma.gameHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserTransactions = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  try {
    const tx = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    res.json(tx);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateSettings = async (req: Request, res: Response): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }

  const { isAnonymous, hideProfileStats } = req.body;

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        isAnonymous: typeof isAnonymous === 'boolean' ? isAnonymous : undefined,
        hideProfileStats: typeof hideProfileStats === 'boolean' ? hideProfileStats : undefined
      }
    });

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getPublicProfile = async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;

  try {
    const targetUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id },
          { tornId: id }
        ]
      },
      select: {
        id: true,
        tornId: true,
        username: true,
        avatarUrl: true,
        totalWagered: true,
        isAnonymous: true,
        hideProfileStats: true,
        medals: true,
        vipLevelOverride: true,
        createdAt: true,
        role: true
      }
    });

    if (!targetUser) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const viewer = (req as any).user;
    const isStaff = viewer && ['ADMIN', 'MODERATOR', 'TESTER'].includes(viewer.role);
    const vipInfo = getVipInfo(targetUser.totalWagered, targetUser.vipLevelOverride);

    if (targetUser.hideProfileStats && !isStaff) {
      res.json({
          id: targetUser.id,
          tornId: targetUser.tornId,
          username: targetUser.username,
          avatarUrl: targetUser.avatarUrl,
          isAnonymous: targetUser.isAnonymous,
          hideProfileStats: true,
          totalWagered: 0,
          medals: targetUser.medals,
          vipLevelOverride: null,
          vipTier: vipInfo.currentTier.name,
          vipTierColor: vipInfo.currentTier.color,
          createdAt: targetUser.createdAt,
          role: targetUser.role,
          lastBets: []
        });
        return;
    }

    let lastBets: any[] = [];
    if (!targetUser.hideProfileStats || isStaff) {
      lastBets = await prisma.gameHistory.findMany({
        where: { userId: targetUser.id },
        orderBy: { createdAt: 'desc' },
        take: 20
      });
    }

    res.json({
      ...targetUser,
      vipTier: vipInfo.currentTier.name,
      vipTierColor: vipInfo.currentTier.color,
      lastBets
    });
  } catch (error) {
    console.error("Get public profile error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
