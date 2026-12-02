import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import authRouter from './auth.routes.js';
import ingredientRouter from './ingredient.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use(authenticate);
router.use('/ingredients', ingredientRouter);

export default router;
