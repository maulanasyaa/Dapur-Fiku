import type { NextFunction, Request, Response } from 'express';
import * as transactionServices from '../services/transaction.service.js';

export const createTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const body = req.validated?.body;
    const { transaction, isReplay } =
      await transactionServices.createTransaction(req.user!.id, body);
    // 201 = baru dibuat, 200 = request ulang (sudah tersimpan sebelumnya).
    return res.status(isReplay ? 200 : 201).json(transaction);
  } catch (error) {
    next(error);
  }
};
