import type { NextFunction, Request, Response } from 'express';
import {
  answerQuestion,
  extractTransaction,
  listGenAiHistory,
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

export const summaryHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await listGenAiHistory(req.user!.id, req.validated?.query);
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
