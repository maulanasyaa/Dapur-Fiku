import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export const notFound = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  next(new ApiError(404, 'Route tidak ditemukan'));
};

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (res.headersSent) return next(err);

  let error =
    err instanceof ApiError ? err : new ApiError(500, 'Internal server error');
  if ((err as any)?.code === 'P2002')
    error = new ApiError(409, 'Data sudah ada');

  const status = error.statusCode ?? 500;
  const expose =
    status < 500 &&
    (error instanceof ApiError || (err as any)?.expose === true);

  logger[status >= 500 ? 'error' : 'warn'](
    { err, reqId: req.id },
    error.message
  );

  res.status(status).json({
    success: false,
    message: expose ? error.message : 'Internal server error',
    ...(expose && error.details && { details: error.details }),
    requestId: req.id,
    ...(env.NODE_ENV === 'development' && { stack: error.stack }),
  });
};
