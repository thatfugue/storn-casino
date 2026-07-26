import { Request, Response } from 'express';
import { prisma } from '../db';

export const getChatHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const room = req.query.room as string || 'general';
    const user = (req as any).user;

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (dbUser?.chatBanned) {
      res.status(403).json({ error: 'Banned from chat', chatBanned: true });
      return;
    }

    if (room === 'staff' && user.role === 'USER') {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const messages = await prisma.chatMessage.findMany({
      where: {
        room: room,
        isDeleted: false
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 50,
      include: {
        user: { select: { id: true, username: true, role: true, avatarUrl: true, isAnonymous: true } }
      }
    });

    res.json(messages.reverse());
  } catch (error) {
    console.error('Fetch chat history error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
};

export const getUserChatStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const targetUser = await prisma.user.findUnique({
      where: { id: userId as string },
      select: { chatBanned: true, muteExpiresAt: true, chatPenaltyReason: true }
    });
    
    if (!targetUser) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json(targetUser);
  } catch (error) {
    console.error('Fetch user chat status error:', error);
    res.status(500).json({ error: 'Failed to fetch user status' });
  }
};
