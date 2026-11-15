import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, 'Token tidak ada'));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub ?? '', role: payload.role };
    next();
  } catch {
    next(new ApiError(401, 'Token tidak valid atau kedaluwarsa'));
  }
};

export const authorize =
  (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (roles.includes(req.user?.role ?? '')) {
      next();
    } else {
      next(new ApiError(403, 'Akses ditolak'));
    }
  };
