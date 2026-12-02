import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import authRouter from './auth.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use(authenticate);

export default router;
