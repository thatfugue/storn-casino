import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { prisma } from '../db';

let io: SocketIOServer;

interface AuthenticatedSocket extends Socket {
  user?: any;
}

let isChatLocked = false;

const userRateLimits = new Map<string, number>();

export const emitChatPunishment = (userId: string, data: any) => {
  if (io) {
    io.to(`user_${userId}`).emit('chat_punishment', data);
  }
};

export const emitLiveFeedUpdate = (data: any) => {
  if (io) {
    io.emit('live_feed_update', data);
  }
};

export const initChatService = (server: HttpServer) => {
  io = new SocketIOServer(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
      const user = await prisma.user.findUnique({ where: { id: decoded.id } });

      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }
      
      if (user.chatBanned) {
        return next(new Error('Authentication error: Banned from chat'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    const user = socket.user;
    if (!user) return;

    socket.join('general');
    socket.join(`user_${user.id}`);

    if (user.role === 'MODERATOR' || user.role === 'ADMIN' || user.role === 'TESTER') {
      socket.join('staff');
    }

    socket.emit('chat_initial_state', { isChatLocked });

    socket.on('send_message', async (data) => {
      try {
        const { room, content } = data;
        
        if (!content || typeof content !== 'string' || content.trim().length === 0) return;
        if (content.length > 500) return;
        
        if (room !== 'general' && room !== 'staff') return;
        if (room === 'staff' && user.role === 'USER') return;

        if (isChatLocked && user.role === 'USER') {
          socket.emit('chat_error', { message: 'Chat is currently paused by an administrator.' });
          return;
        }

        if (user.role === 'USER') {
          const lastMsgTime = userRateLimits.get(user.id);
          const now = Date.now();
          if (lastMsgTime && now - lastMsgTime < 3000) {
            socket.emit('chat_error', { message: 'Please wait 3 seconds between messages.' });
            return;
          }
          userRateLimits.set(user.id, now);
        }

        const currentUser = await prisma.user.findUnique({ where: { id: user.id } });
        if (!currentUser || currentUser.chatBanned) return;
        if (currentUser.muteExpiresAt && new Date() < currentUser.muteExpiresAt) {
          socket.emit('chat_error', { message: 'You are currently muted.' });
          return;
        }

        const chatMsg = await prisma.chatMessage.create({
          data: {
            userId: user.id,
            content: content.trim(),
            room: room
          },
          include: {
            user: { select: { id: true, username: true, role: true, avatarUrl: true, isAnonymous: true } }
          }
        });

        io.to(room).emit('new_message', chatMsg);

      } catch (error) {
        console.error("Chat error:", error);
      }
    });

    socket.on('delete_message', async (data) => {
      if (user.role === 'USER') return;
      try {
        const { messageId, room } = data;
        const msg = await prisma.chatMessage.findUnique({ where: { id: messageId } });
        if (!msg) return;

        await prisma.chatMessage.update({
          where: { id: messageId },
          data: { isDeleted: true }
        });

        io.to(room).emit('message_deleted', { messageId });
      } catch (error) {
        console.error("Delete msg error:", error);
      }
    });

    socket.on('toggle_chat_lock', () => {
      if (user.role !== 'ADMIN' && user.role !== 'TESTER') return;
      isChatLocked = !isChatLocked;
      
      const eventName = isChatLocked ? 'chat_locked' : 'chat_unlocked';
      io.emit(eventName);
      
      io.to('staff').emit('new_message', {
        id: 'system-' + Date.now(),
        content: `Chat has been ${isChatLocked ? 'PAUSED' : 'UNPAUSED'} by ${user.username}.`,
        user: { id: 'system', username: 'System', role: 'ADMIN' },
        room: 'staff',
        createdAt: new Date()
      });
    });

    socket.on('clear_chat', async () => {
      if (user.role !== 'ADMIN' && user.role !== 'TESTER') return;
      try {
        await prisma.chatMessage.updateMany({
          where: { room: 'general' },
          data: { isDeleted: true }
        });
        
        io.emit('chat_cleared');
        
        io.to('staff').emit('new_message', {
          id: 'system-' + Date.now(),
          content: `Global chat was CLEARED by ${user.username}.`,
          user: { id: 'system', username: 'System', role: 'ADMIN' },
          room: 'staff',
          createdAt: new Date()
        });
      } catch (error) {
        console.error("Clear chat error:", error);
      }
    });

    socket.on('mute_user', async (data) => {
      if (user.role === 'USER') return;
      try {
        const { targetUserId, durationMinutes, reason } = data;
        const target = await prisma.user.findUnique({ where: { id: targetUserId } });
        if (!target) return;
        
        if (target.role === 'ADMIN' || target.role === 'TESTER') return;
        if (user.role === 'MODERATOR' && target.role === 'MODERATOR') return;

        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes);

        await prisma.user.update({
          where: { id: targetUserId },
          data: { muteExpiresAt: expiresAt, chatPenaltyReason: reason || 'Violation of rules' }
        });

        await prisma.chatPenalty.create({
          data: {
            userId: targetUserId,
            type: 'MUTE',
            reason: reason || 'Violation of rules',
            status: 'ACTIVE',
            expiresAt,
            issuerId: user.id
          }
        });
        
        await prisma.actionLog.create({
          data: { actorId: user.id, targetId: targetUserId, actionType: 'CHAT_MUTE', details: `Muted for ${durationMinutes} minutes via Chat. Reason: ${reason || 'None'}` }
        });

        io.to('staff').emit('new_message', {
          id: 'system-' + Date.now(),
          content: `${user.username} muted ${target.username} for ${durationMinutes} minutes. Reason: ${reason || 'None'}`,
          user: { id: 'system', username: 'System', role: 'ADMIN' },
          room: 'staff',
          createdAt: new Date()
        });

        io.to(`user_${targetUserId}`).emit('chat_punishment', {
          type: 'mute',
          expiresAt,
          reason: reason || 'Violation of rules'
        });

      } catch (error) {
         console.error("Mute user error:", error);
      }
    });

    socket.on('unmute_user', async (data) => {
      if (user.role === 'USER') return;
      try {
        const { targetUserId } = data;
        const target = await prisma.user.findUnique({ where: { id: targetUserId } });
        if (!target) return;
        
        if (target.role === 'ADMIN' || target.role === 'TESTER') return;
        if (user.role === 'MODERATOR' && target.role === 'MODERATOR') return;

        await prisma.user.update({
          where: { id: targetUserId },
          data: { muteExpiresAt: null, chatPenaltyReason: null }
        });

        const activeMute = await prisma.chatPenalty.findFirst({
          where: { userId: targetUserId, type: 'MUTE', status: 'ACTIVE' }
        });
        if (activeMute) {
          await prisma.chatPenalty.update({
            where: { id: activeMute.id },
            data: { status: 'REMOVED', removedAt: new Date(), removerId: user.id }
          });
        }
        
        await prisma.actionLog.create({
          data: { actorId: user.id, targetId: targetUserId, actionType: 'CHAT_UNMUTE', details: `Removed mute via Chat.` }
        });

        io.to('staff').emit('new_message', {
          id: 'system-' + Date.now(),
          content: `${user.username} unmuted ${target.username}.`,
          user: { id: 'system', username: 'System', role: 'ADMIN' },
          room: 'staff',
          createdAt: new Date()
        });

        io.to(`user_${targetUserId}`).emit('chat_punishment', {
          type: 'unmute'
        });
      } catch (error) {
         console.error("Unmute user error:", error);
      }
    });

    socket.on('ban_user', async (data) => {
      if (user.role === 'USER') return;
      try {
        const { targetUserId, reason } = data;
        const target = await prisma.user.findUnique({ where: { id: targetUserId } });
        if (!target) return;
        
        if (target.role === 'ADMIN' || target.role === 'TESTER') return;
        if (user.role === 'MODERATOR' && target.role === 'MODERATOR') return;

        await prisma.user.update({
          where: { id: targetUserId },
          data: { chatBanned: true, chatPenaltyReason: reason || 'Severe violation of rules' }
        });

        await prisma.chatPenalty.create({
          data: {
            userId: targetUserId,
            type: 'BAN',
            reason: reason || 'Severe violation of rules',
            status: 'ACTIVE',
            issuerId: user.id
          }
        });

        await prisma.actionLog.create({
          data: { actorId: user.id, targetId: targetUserId, actionType: 'CHAT_BAN', details: `Banned via Chat. Reason: ${reason || 'None'}` }
        });

        io.to('staff').emit('new_message', {
          id: 'system-' + Date.now(),
          content: `${user.username} permanently banned ${target.username} from chat. Reason: ${reason || 'None'}`,
          user: { id: 'system', username: 'System', role: 'ADMIN' },
          room: 'staff',
          createdAt: new Date()
        });

        io.to(`user_${targetUserId}`).emit('chat_punishment', {
          type: 'ban',
          reason: reason || 'Severe violation of rules'
        });

      } catch (error) {
         console.error("Ban user error:", error);
      }
    });

    socket.on('unban_user', async (data) => {
      if (user.role === 'USER') return;
      try {
        const { targetUserId } = data;
        const target = await prisma.user.findUnique({ where: { id: targetUserId } });
        if (!target) return;
        
        if (target.role === 'ADMIN' || target.role === 'TESTER') return;
        if (user.role === 'MODERATOR' && target.role === 'MODERATOR') return;

        await prisma.user.update({
          where: { id: targetUserId },
          data: { chatBanned: false, chatPenaltyReason: null }
        });

        const activeBan = await prisma.chatPenalty.findFirst({
          where: { userId: targetUserId, type: 'BAN', status: 'ACTIVE' }
        });
        if (activeBan) {
          await prisma.chatPenalty.update({
            where: { id: activeBan.id },
            data: { status: 'REMOVED', removedAt: new Date(), removerId: user.id }
          });
        }
        
        await prisma.actionLog.create({
          data: { actorId: user.id, targetId: targetUserId, actionType: 'CHAT_UNBAN', details: `Removed chat ban via Chat.` }
        });

        io.to('staff').emit('new_message', {
          id: 'system-' + Date.now(),
          content: `${user.username} unbanned ${target.username}.`,
          user: { id: 'system', username: 'System', role: 'ADMIN' },
          room: 'staff',
          createdAt: new Date()
        });

        io.to(`user_${targetUserId}`).emit('chat_punishment', {
          type: 'unban'
        });

      } catch (error) {
         console.error("Unban user error:", error);
      }
    });

    socket.on('disconnect', () => {
    });
  });
};
