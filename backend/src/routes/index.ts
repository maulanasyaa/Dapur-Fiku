import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';
import authRouter from './auth.routes.js';
import ingredientRouter from './ingredient.routes.js';
import productRouter from './product.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use(authenticate);
router.use('/ingredients', ingredientRouter);
router.use('/products', productRouter);

export default router;
