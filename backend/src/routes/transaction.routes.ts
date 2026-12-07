import { Router } from 'express';
import {
  createTransaction,
  getTransaction,
  listTransactions,
} from '../controllers/transaction.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  createTransactionSchema,
  listTransactionsSchema,
} from '../validators/transaction.validator.js';

const router = Router();

router.get('/', validate(listTransactionsSchema), listTransactions);
router.get('/:id', getTransaction);
router.post('/', validate(createTransactionSchema), createTransaction);

export default router;
