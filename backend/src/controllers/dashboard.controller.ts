import type { NextFunction, Request, Response } from 'express';
import { getDashboardSummary } from '../services/dashboard.service.js';

export const getDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const days = req.query.days ? Number(req.query.days) : undefined;
    const summary = await getDashboardSummary(req.user?.id, days);
    return res.json(summary);
  } catch (error) {
    next(error);
  }
};
