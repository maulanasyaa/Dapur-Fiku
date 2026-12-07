import { Router } from 'express';
import { createTransaction } from '../controllers/transaction.controller.js';
import { validate } from '../middlewares/validate.js';
import { createTransactionSchema } from '../validators/transaction.validator.js';

const router = Router();

router.post('/', validate(createTransactionSchema), createTransaction);

export default router;
