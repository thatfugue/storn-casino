import { Router } from 'express';
import { startMines, revealMines, cashoutMines, getGameHistory, getActiveMines, getLiveFeed } from '../controllers/gameController';
import { authenticateJWT } from '../controllers/authController';

const router = Router();

router.get('/mines/active', authenticateJWT, getActiveMines);
router.post('/mines/start', authenticateJWT, startMines);
router.post('/mines/reveal', authenticateJWT, revealMines);
router.post('/mines/cashout', authenticateJWT, cashoutMines);

router.get('/history', getGameHistory);
router.get('/live-feed', getLiveFeed);

export default router;
