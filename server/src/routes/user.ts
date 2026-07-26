import { Router } from 'express';
import { getNotifications, markAsRead } from '../controllers/notificationController';
import { getUserHistory, getUserTransactions, updateSettings, getPublicProfile } from '../controllers/userController';
import { authenticateJWT, optionalAuthenticateJWT } from '../controllers/authController';

const router = Router();

router.get('/notifications', authenticateJWT, getNotifications);
router.post('/notifications/read', authenticateJWT, markAsRead);
router.get('/history', authenticateJWT, getUserHistory);
router.get('/transactions', authenticateJWT, getUserTransactions);
router.put('/settings', authenticateJWT, updateSettings);
router.get('/profile/:id', optionalAuthenticateJWT, getPublicProfile);

export default router;
