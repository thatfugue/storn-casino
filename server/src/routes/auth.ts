import { Router } from 'express';
import { loginWithTorn, authenticateJWT, getMe } from '../controllers/authController';

const router = Router();

router.post('/login', loginWithTorn);
router.get('/me', authenticateJWT, getMe);

export default router;
