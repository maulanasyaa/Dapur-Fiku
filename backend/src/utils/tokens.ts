import jwt, { JwtPayload, type SignOptions } from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

export interface AuthUser {
  id: string;
  role: string;
}

interface AccessTokenPayload extends JwtPayload {
  role: string;
}

export const signAccessToken = (user: AuthUser): string => {
  const options: SignOptions = {
    algorithm: 'HS256',
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ role: user.role }, env.JWT_SECRET, options);
};

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as AccessTokenPayload;

export const generateRefreshToken = (): string =>
  randomBytes(32).toString('base64url');

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
