import type { NextFunction, Request, Response } from 'express';
import {
  answerQuestion,
  extractTransaction,
  summarizeTransactions,
} from '../services/ai.service.js';

export const extract = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await extractTransaction(req.validated?.body);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

export const predict = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await answerQuestion(req.validated?.body);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};

export const summary = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await summarizeTransactions(req.user!.id, req.validated?.body);
    return res.json(result);
  } catch (error) {
    next(error);
  }
};
