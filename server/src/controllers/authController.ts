import { Request, Response } from 'express';
import { prisma } from '../db';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_dev';

export const loginWithTorn = async (req: Request, res: Response): Promise<void> => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      res.status(400).json({ error: 'API Key is required' });
      return;
    }

    const tornRes = await axios.get(`https://api.torn.com/user/?selections=profile&key=${apiKey}`);
    
    if (tornRes.data.error) {
      res.status(401).json({ error: 'Invalid Torn API Key' });
      return;
    }

    const { player_id, name, profile_image } = tornRes.data;
    const tornIdStr = String(player_id);

    let user = await prisma.user.findUnique({
      where: { tornId: tornIdStr }
    });

    if (!user) {
      const memoCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      
      user = await prisma.user.create({
        data: {
          tornId: tornIdStr,
          username: name,
          apiKey: apiKey,
          avatarUrl: profile_image,
          memoCode: memoCode,
        }
      });
    } else {
      if (user.status === 'BANNED' && user.penaltyExpiresAt && new Date() > user.penaltyExpiresAt) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { status: 'ACTIVE', penaltyReason: null, penaltyExpiresAt: null, username: name, avatarUrl: profile_image, apiKey: apiKey }
        });
      } else if (user.status === 'BANNED') {
        res.status(403).json({ error: `Your account is BANNED. Reason: ${user.penaltyReason || 'No reason provided.'}` });
        return;
      } else {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            username: name,
            avatarUrl: profile_image,
            apiKey: apiKey
          }
        });
      }
    }
    const token = jwt.sign(
      { id: user.id, tornId: user.tornId, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        tornId: user.tornId,
        username: user.username,
        avatarUrl: user.avatarUrl,
        balance: user.balance,
        role: user.role,
        memoCode: user.memoCode,
        chatBanned: user.chatBanned,
        muteExpiresAt: user.muteExpiresAt,
        chatPenaltyReason: user.chatPenaltyReason,
        totalWagered: user.totalWagered,
        isAnonymous: user.isAnonymous,
        hideProfileStats: user.hideProfileStats,
        vipLevelOverride: user.vipLevelOverride,
        medals: user.medals
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json({
      id: user.id,
      tornId: user.tornId,
      username: user.username,
      avatarUrl: user.avatarUrl,
      balance: user.balance,
      role: user.role,
      memoCode: user.memoCode,
      chatBanned: user.chatBanned,
      muteExpiresAt: user.muteExpiresAt,
      chatPenaltyReason: user.chatPenaltyReason,
      totalWagered: user.totalWagered,
      isAnonymous: user.isAnonymous,
      hideProfileStats: user.hideProfileStats,
      vipLevelOverride: user.vipLevelOverride,
      medals: user.medals
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const authenticateJWT = (req: Request, res: Response, next: Function): void => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, async (err: any, decodedUser: any) => {
      if (err) {
        return res.sendStatus(403);
      }
      
      try {
        const dbUser = await prisma.user.findUnique({ where: { id: decodedUser.id } });
        if (!dbUser) return res.sendStatus(401);

        if (dbUser.status === 'BANNED') {
          if (dbUser.penaltyExpiresAt && new Date() > dbUser.penaltyExpiresAt) {
            await prisma.user.update({ where: { id: dbUser.id }, data: { status: 'ACTIVE', penaltyExpiresAt: null, penaltyReason: null } });
            dbUser.status = 'ACTIVE';
          } else {
            return res.status(403).json({ error: 'Account Banned' });
          }
        }
        
        (req as any).user = dbUser;
        next();
      } catch (e) {
        return res.sendStatus(500);
      }
    });
  } else {
    res.sendStatus(401);
  }
};

export const optionalAuthenticateJWT = (req: Request, res: Response, next: Function): void => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, async (err: any, decodedUser: any) => {
      if (!err && decodedUser) {
        try {
          const dbUser = await prisma.user.findUnique({ where: { id: decodedUser.id } });
          if (dbUser) {
            (req as any).user = dbUser;
          }
        } catch (e) {}
      }
      next();
    });
  } else {
    next();
  }
};
