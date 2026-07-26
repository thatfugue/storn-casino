import { Router } from 'express';
import { getChatHistory, getUserChatStatus } from '../controllers/chatController';
import { authenticateJWT } from '../controllers/authController';

const router = Router();

router.get('/history', authenticateJWT, getChatHistory);
router.get('/user-status/:userId', authenticateJWT, getUserChatStatus);

export default router;
