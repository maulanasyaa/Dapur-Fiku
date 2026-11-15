import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export const requestId = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  req.id = req.get('x-request-id') ?? randomUUID();
  res.set('X-Request-Id', req.id);
  next();
};
