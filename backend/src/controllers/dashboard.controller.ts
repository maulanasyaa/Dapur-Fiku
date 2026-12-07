import type { NextFunction, Request, Response } from 'express';
import { getDashboardSummary } from '../services/dashboard.service.js';

export const getDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const summary = await getDashboardSummary(req.user?.id);
    return res.json(summary);
  } catch (error) {
    next(error);
  }
};
