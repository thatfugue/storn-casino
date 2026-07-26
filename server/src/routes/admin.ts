import { Router } from 'express';
import { authenticateJWT } from '../controllers/authController';
import { 
  requireModerator, 
  requireAdmin, 
  getStats, 
  getLiveFeed, 
  getUsers, 
  updateUserBalance,
  manageAccess,
  getPendingWithdrawals,
  approveWithdrawal,
  getSettings,
  updateSettings,
  getActionLogs,
  sendNotification,
  requestWithdrawal,
  getDeposits,
  manageChatPenalty,
  getChatPenalties,
  manageUserProfile
} from '../controllers/adminController';

const router = Router();

router.post('/withdraw', authenticateJWT, requestWithdrawal);

router.get('/settings', authenticateJWT, requireAdmin, getSettings);
router.post('/settings', authenticateJWT, requireAdmin, updateSettings);
router.post('/user/:id/profile', authenticateJWT, requireModerator, manageUserProfile);

router.post('/users/balance', authenticateJWT, requireAdmin, updateUserBalance);
router.post('/users/access', authenticateJWT, requireAdmin, manageAccess);

router.use(authenticateJWT);

router.post('/users/chat-penalty', requireModerator, manageChatPenalty);
router.get('/chat-penalties', requireModerator, getChatPenalties);
router.get('/stats', requireModerator, getStats);
router.get('/live-feed', requireModerator, getLiveFeed);
router.get('/users', requireModerator, getUsers);
router.get('/withdrawals', requireModerator, getPendingWithdrawals);
router.get('/deposits', requireModerator, getDeposits);
router.post('/withdrawals/approve', requireModerator, approveWithdrawal);
router.get('/logs', requireModerator, getActionLogs);

router.get('/settings', requireAdmin, getSettings);
router.post('/settings', requireAdmin, updateSettings);
router.post('/notification', requireAdmin, sendNotification);

export default router;
