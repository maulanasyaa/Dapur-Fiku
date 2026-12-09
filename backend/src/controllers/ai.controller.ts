import type { NextFunction, Request, Response } from 'express';
import { extractTransaction } from '../services/ai.service.js';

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
