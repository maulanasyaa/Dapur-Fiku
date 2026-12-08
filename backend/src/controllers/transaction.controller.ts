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

export const updateTransaction = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const transaction = await transactionServices.updateTransaction(
      req.user!.id,
      req.params.id,
      req.validated?.body
    );
    return res.json(transaction);
  } catch (error) {
    next(error);
  }
};

export const deleteTransaction = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const deleted = await transactionServices.deleteTransaction(
      req.user!.id,
      req.params.id
    );
    return res.json(deleted);
  } catch (error) {
    next(error);
  }
};

export const listTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.validated?.query;
    const result = await transactionServices.listTransactions(
      req.user!.id,
      query
    );
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getTransaction = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const transaction = await transactionServices.getTransactionById(
      req.user!.id,
      req.params.id
    );
    return res.json(transaction);
  } catch (error) {
    next(error);
  }
};
