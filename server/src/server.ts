import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { prisma } from './db';
import authRoutes from './routes/auth';
import gameRoutes from './routes/game';
import adminRoutes from './routes/admin';
import userRoutes from './routes/user';
import chatRoutes from './routes/chat';
import { startDepositPolling } from './services/depositCron';
import { initChatService } from './services/chatService';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

app.get('/api/settings', async (req, res) => {
  try {
    let settings = await prisma.systemSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await prisma.systemSettings.create({ data: { id: 'default' } });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/chat', chatRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Storn Casino API is running' });
});

initChatService(server);

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  startDepositPolling();
});
