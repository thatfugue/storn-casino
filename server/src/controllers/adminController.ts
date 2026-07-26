import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db';
import { emitChatPunishment } from '../services/chatService';

export const logAction = async (actorId: string, actionType: string, details: string, targetId?: string) => {
  await prisma.actionLog.create({
    data: { actorId, actionType, details, targetId }
  });
};

export const requireModerator = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR' && user.role !== 'TESTER')) {
    res.status(403).json({ error: 'Forbidden. Requires Moderator role.' }); return;
  }
  next();
};

export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const userId = (req as any).user?.id;
  if (!userId) { res.status(401).json({ error: 'Unauthorized' }); return; }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || (user.role !== 'ADMIN' && user.role !== 'TESTER')) {
    res.status(403).json({ error: 'Forbidden. Requires Admin role.' }); return;
  }
  next();
};

export const getStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const totalUsers = await prisma.user.count();
    
    const wagersAgg = await prisma.gameHistory.aggregate({ _sum: { betAmount: true, payout: true } });
    const depositsAgg = await prisma.transaction.aggregate({ where: { type: 'DEPOSIT', status: 'COMPLETED' }, _sum: { amount: true } });
    const liabilityAgg = await prisma.user.aggregate({ _sum: { balance: true } });

    const wagered = wagersAgg._sum.betAmount || 0;
    const payouts = wagersAgg._sum.payout || 0;
    const deposits = depositsAgg._sum.amount || 0;
    const liability = liabilityAgg._sum.balance || 0;
    const casinoProfit = wagered - payouts;

    res.json({ users: totalUsers, wagered, payouts, deposits, liability, casinoProfit });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getLiveFeed = async (req: Request, res: Response): Promise<void> => {
  try {
    const games = await prisma.gameHistory.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { username: true } } }
    });
    const txs = await prisma.transaction.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { username: true } } }
    });

    const feed = [...games.map(g => ({ ...g, feedType: 'GAME' })), ...txs.map(t => ({ ...t, feedType: 'TX' }))]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 30);

    res.json(feed);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getChatPenalties = async (req: Request, res: Response): Promise<void> => {
  try {
    const penalties = await prisma.chatPenalty.findMany({
      orderBy: { issuedAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, username: true, tornId: true } },
        issuer: { select: { id: true, username: true } },
        remover: { select: { id: true, username: true } }
      }
    });
    res.json(penalties);
  } catch (error) {
    console.error("Get chat penalties error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const manageUserProfile = async (req: Request, res: Response): Promise<void> => {
  const adminId = (req as any).user?.id;
  const targetUserId = req.params.id as string;
  const { medals, vipLevelOverride } = req.body;

  try {
    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const dataToUpdate: any = {};
    if (medals !== undefined) {
      dataToUpdate.medals = { set: Array.isArray(medals) ? medals : [] };
    }
    if (vipLevelOverride !== undefined) {
      dataToUpdate.vipLevelOverride = vipLevelOverride === '' ? null : vipLevelOverride;
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: dataToUpdate,
      select: { id: true, username: true, medals: true, vipLevelOverride: true }
    });

    await prisma.actionLog.create({
      data: {
        actorId: adminId,
        targetId: targetUserId,
        actionType: 'PROFILE_EDIT',
        details: `Edited profile: Medals [${updated.medals.join(',')}], VIP Override: ${updated.vipLevelOverride || 'None'}`
      }
    });

    res.json({ success: true, user: updated });
  } catch (error) {
    console.error("Manage user profile error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { balance: 'desc' },
      select: { id: true, tornId: true, username: true, balance: true, role: true, status: true, totalWagered: true, createdAt: true, chatBanned: true, muteExpiresAt: true, chatPenaltyReason: true, medals: true, vipLevelOverride: true }
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const manageAccess = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, role, status, durationHours, reason } = req.body;
    
    const user = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    let penaltyExpiresAt = null;
    if (durationHours && durationHours > 0) {
      penaltyExpiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        role: role || user.role,
        status: status || user.status,
        penaltyReason: reason || null,
        penaltyExpiresAt
      }
    });

    await prisma.actionLog.create({
      data: { 
        actorId: adminId, 
        targetId: targetUserId, 
        actionType: 'MANAGE_ACCESS', 
        details: `Set Status: ${status || user.status}, Role: ${role || user.role}. Reason: ${reason || 'None'}` 
      }
    });

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const manageChatPenalty = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, action, durationHours, reason } = req.body;
    
    const user = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const admin = await prisma.user.findUnique({ where: { id: adminId } });
    
    if (user.role === 'ADMIN' || user.role === 'TESTER') {
      res.status(403).json({ error: 'Cannot penalize an ADMIN or TESTER' });
      return;
    }
    if (admin?.role === 'MODERATOR' && user.role === 'MODERATOR') {
      res.status(403).json({ error: 'Cannot penalize a fellow MODERATOR' });
      return;
    }

    let dataToUpdate: any = {};
    let eventType = '';
    let logActionType = '';
    let details = '';

    if (action === 'mute') {
      const expiresAt = new Date();
      if (durationHours && durationHours > 0) {
        expiresAt.setHours(expiresAt.getHours() + durationHours);
      } else {
        expiresAt.setFullYear(expiresAt.getFullYear() + 10);
      }
      dataToUpdate = { muteExpiresAt: expiresAt, chatPenaltyReason: reason || 'Violation of rules' };
      eventType = 'mute';
      logActionType = 'CHAT_MUTE';
      details = `Muted for ${durationHours || 'permanent'} hours. Reason: ${reason}`;
      emitChatPunishment(targetUserId, { type: 'mute', expiresAt, reason: reason || 'Violation of rules' });
      
      await prisma.chatPenalty.create({
        data: {
          userId: targetUserId,
          type: 'MUTE',
          reason: reason || 'Violation of rules',
          status: 'ACTIVE',
          expiresAt,
          issuerId: adminId
        }
      });
    } else if (action === 'unmute') {
      dataToUpdate = { muteExpiresAt: null, chatPenaltyReason: null };
      eventType = 'unmute';
      logActionType = 'CHAT_UNMUTE';
      details = `Removed mute penalty.`;
      emitChatPunishment(targetUserId, { type: 'unmute' });

      const activeMute = await prisma.chatPenalty.findFirst({
        where: { userId: targetUserId, type: 'MUTE', status: 'ACTIVE' }
      });
      if (activeMute) {
        await prisma.chatPenalty.update({
          where: { id: activeMute.id },
          data: { status: 'REMOVED', removedAt: new Date(), removerId: adminId }
        });
      }
    } else if (action === 'ban') {
      dataToUpdate = { chatBanned: true, chatPenaltyReason: reason || 'Severe violation of rules' };
      eventType = 'ban';
      logActionType = 'CHAT_BAN';
      details = `Banned from chat. Reason: ${reason}`;
      emitChatPunishment(targetUserId, { type: 'ban', reason: reason || 'Severe violation of rules' });

      await prisma.chatPenalty.create({
        data: {
          userId: targetUserId,
          type: 'BAN',
          reason: reason || 'Severe violation of rules',
          status: 'ACTIVE',
          issuerId: adminId
        }
      });
    } else if (action === 'unban') {
      dataToUpdate = { chatBanned: false, chatPenaltyReason: null };
      eventType = 'unmute';
      logActionType = 'CHAT_UNBAN';
      details = `Removed chat ban.`;
      emitChatPunishment(targetUserId, { type: 'unban' });

      const activeBan = await prisma.chatPenalty.findFirst({
        where: { userId: targetUserId, type: 'BAN', status: 'ACTIVE' }
      });
      if (activeBan) {
        await prisma.chatPenalty.update({
          where: { id: activeBan.id },
          data: { status: 'REMOVED', removedAt: new Date(), removerId: adminId }
        });
      }
    } else {
      res.status(400).json({ error: 'Invalid action' });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: dataToUpdate
    });

    await prisma.actionLog.create({
      data: { 
        actorId: adminId, 
        targetId: targetUserId, 
        actionType: logActionType, 
        details 
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error("Manage chat penalty error:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUserBalance = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, amount, reason } = req.body;
    
    if (typeof amount !== 'number' || isNaN(amount) || amount === 0 || amount % 1 !== 0) { res.status(400).json({ error: 'Invalid amount. Must be a non-zero integer.' }); return; }

    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) { res.status(404).json({ error: 'User not found' }); return; }

    const newBalance = targetUser.balance + amount;
    if (newBalance < 0) { res.status(400).json({ error: 'Balance cannot be negative' }); return; }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { balance: newBalance } });
      await tx.actionLog.create({
        data: { actorId: adminId, targetId: targetUserId, actionType: 'BALANCE_EDIT', details: `Added ${amount}. New balance: ${newBalance}. Reason: ${reason}` }
      });
    });

    res.json({ success: true, newBalance });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUserRole = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, role } = req.body;
    
    if (!['USER', 'MODERATOR', 'ADMIN', 'TESTER'].includes(role)) { res.status(400).json({ error: 'Invalid role' }); return; }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { role } });
      await tx.actionLog.create({
        data: { actorId: adminId, targetId: targetUserId, actionType: 'ROLE_EDIT', details: `Changed role to ${role}` }
      });
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUserStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, status } = req.body;
    
    if (!['ACTIVE', 'RESTRICTED', 'BANNED'].includes(status)) { res.status(400).json({ error: 'Invalid status' }); return; }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { status } });
      await tx.actionLog.create({
        data: { actorId: adminId, targetId: targetUserId, actionType: 'STATUS_EDIT', details: `Changed status to ${status}` }
      });
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getDeposits = async (req: Request, res: Response): Promise<void> => {
  try {
    const deposits = await prisma.transaction.findMany({
      where: { type: 'DEPOSIT' },
      take: 100,
      include: { 
        user: { select: { username: true, tornId: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(deposits);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getPendingWithdrawals = async (req: Request, res: Response): Promise<void> => {
  try {
    const withdrawals = await prisma.transaction.findMany({
      where: { type: 'WITHDRAWAL' },
      take: 100,
      include: { 
        user: { select: { username: true, tornId: true } },
        processedBy: { select: { username: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(withdrawals);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const approveWithdrawal = async (req: Request, res: Response): Promise<void> => {
  try {
    const modId = (req as any).user.id;
    const { txId, action, rejectReason } = req.body;
    
    const tx = await prisma.transaction.findUnique({ where: { id: txId } });
    if (!tx || tx.type !== 'WITHDRAWAL') { res.status(400).json({ error: 'Invalid transaction' }); return; }

    if (action === 'approve') {
      await prisma.$transaction(async (prismaTx) => {
        const updated = await prismaTx.transaction.updateMany({ 
          where: { id: txId, status: 'PENDING' }, 
          data: { status: 'APPROVED', processedById: modId } 
        });
        if (updated.count === 0) throw new Error('Transaction already processed');

        await prismaTx.actionLog.create({
          data: { actorId: modId, targetId: tx.userId, actionType: 'WITHDRAWAL_APPROVE', details: `Approved withdrawal of ${tx.amount} (TX: ${txId})` }
        });
        await prismaTx.notification.create({
          data: { userId: tx.userId, title: 'Withdrawal Approved', message: `Your withdrawal of $${tx.amount.toLocaleString()} has been approved.`, type: 'SUCCESS' }
        });
      });
    } else {
      await prisma.$transaction(async (prismaTx) => {
        const updated = await prismaTx.transaction.updateMany({ 
          where: { id: txId, status: 'PENDING' }, 
          data: { status: 'REJECTED', processedById: modId, rejectReason: rejectReason || null } 
        });
        if (updated.count === 0) throw new Error('Transaction already processed');

        await prismaTx.user.update({ where: { id: tx.userId }, data: { balance: { increment: tx.amount } } });
        await prismaTx.actionLog.create({
          data: { actorId: modId, targetId: tx.userId, actionType: 'WITHDRAWAL_REJECT', details: `Rejected withdrawal of ${tx.amount}. Reason: ${rejectReason || 'None'}` }
        });
        await prismaTx.notification.create({
          data: { userId: tx.userId, title: 'Withdrawal Rejected', message: `Your withdrawal of $${tx.amount.toLocaleString()} was rejected. Funds returned to balance. Reason: ${rejectReason || 'None'}`, type: 'ERROR' }
        });
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    if (error.message === 'Transaction already processed') {
      res.status(400).json({ error: 'This transaction was already processed.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const requestWithdrawal = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    const { amount } = req.body;

    if (typeof amount !== 'number' || isNaN(amount) || amount <= 0 || amount % 1 !== 0) { res.status(400).json({ error: 'Invalid amount. Must be a positive integer.' }); return; }

    let settings = await prisma.systemSettings.findUnique({ where: { id: 'default' } });
    if (settings?.withdrawalsPaused) { res.status(403).json({ error: 'Withdrawals are temporarily paused.' }); return; }
    if (settings && (amount < settings.minWithdrawal || amount > settings.maxWithdrawal)) {
      res.status(400).json({ error: `Amount must be between $${settings.minWithdrawal.toLocaleString()} and $${settings.maxWithdrawal.toLocaleString()}` }); return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) { res.status(404).json({ error: 'User not found' }); return; }
    if (user.status === 'BANNED') { res.status(403).json({ error: 'Account is banned.' }); return; }
    if (amount < 850000) {
      res.status(400).json({ error: 'Minimum withdrawal is $850,000 (1 Xanax value).' });
      return;
    }

    if (user.balance < amount) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: userId, balance: { gte: amount } },
        data: { balance: { decrement: amount } }
      });
      if (updated.count === 0) {
        throw new Error('Insufficient balance');
      }
      await tx.transaction.create({ data: { userId, amount, type: 'WITHDRAWAL', status: 'PENDING' } });
      await tx.notification.create({
        data: { userId, title: 'Withdrawal Requested', message: `Your withdrawal of $${amount.toLocaleString()} has been requested and is pending approval.`, type: 'INFO' }
      });
    });

    const updatedUser = await prisma.user.findUnique({ where: { id: userId } });
    res.json({ success: true, newBalance: updatedUser?.balance });
  } catch (error: any) {
    if (error.message === 'Insufficient balance') {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    let settings = await prisma.systemSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.systemSettings.create({ data: { id: 'default' } });
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const data = req.body;
    
    await prisma.$transaction(async (tx) => {
      await tx.systemSettings.upsert({
        where: { id: 'default' },
        update: data,
        create: { id: 'default', ...data }
      });
      await tx.actionLog.create({
        data: { actorId: adminId, actionType: 'SETTINGS_UPDATE', details: `Updated system settings` }
      });
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Settings update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getActionLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const { actionType, actorId, startDate, endDate } = req.query;
    
    const whereClause: any = {};
    if (actionType) {
      whereClause.actionType = String(actionType);
    }
    if (actorId) {
      whereClause.actorId = String(actorId);
    }
    if (startDate || endDate) {
      whereClause.createdAt = {};
      if (startDate) {
        whereClause.createdAt.gte = new Date(String(startDate));
      }
      if (endDate) {
        const end = new Date(String(endDate));
        end.setDate(end.getDate() + 1);
        whereClause.createdAt.lt = end;
      }
    }

    const logs = await prisma.actionLog.findMany({
      where: whereClause,
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: { 
        actor: { select: { username: true } },
        target: { select: { username: true } }
      }
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendNotification = async (req: Request, res: Response): Promise<void> => {
  try {
    const adminId = (req as any).user.id;
    const { targetUserId, title, message, type } = req.body;
    
    if (!['INFO', 'SUCCESS', 'WARNING', 'ERROR'].includes(type)) {
      res.status(400).json({ error: 'Invalid notification type' });
      return;
    }

    if (targetUserId === 'all') {
      const users = await prisma.user.findMany({ select: { id: true } });
      const notifications = users.map(u => ({
        userId: u.id,
        title,
        message,
        type
      }));
      await prisma.notification.createMany({ data: notifications });
      
      await prisma.actionLog.create({
        data: { actorId: adminId, actionType: 'NOTIFICATION_BROADCAST', details: `Sent global notification: ${title}` }
      });
    } else {
      const user = await prisma.user.findUnique({ where: { tornId: targetUserId } });
      if (!user) { res.status(404).json({ error: 'User not found' }); return; }
      
      await prisma.notification.create({
        data: { userId: user.id, title, message, type }
      });
      await prisma.actionLog.create({
        data: { actorId: adminId, targetId: user.id, actionType: 'NOTIFICATION_SEND', details: `Sent notification: ${title}` }
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Send notification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
