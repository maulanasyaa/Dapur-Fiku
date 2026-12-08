import { Router } from 'express';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from '../controllers/transaction.controller.js';
import { validate } from '../middlewares/validate.js';
import {
  createTransactionSchema,
  listTransactionsSchema,
  updateTransactionSchema,
} from '../validators/transaction.validator.js';

const router = Router();

router.get('/', validate(listTransactionsSchema), listTransactions);
router.get('/:id', getTransaction);
router.post('/', validate(createTransactionSchema), createTransaction);
router.put('/:id', validate(updateTransactionSchema), updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
