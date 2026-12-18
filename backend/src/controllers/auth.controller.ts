import type { NextFunction, Request, Response } from 'express';
import * as authServices from '../services/auth.service.js';
import { LoginInput, RegisterInput, UpdateProfileInput } from '../types/auth.js';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
};

const setAuthCookies = (res: Response, accessToken: string, refreshToken: string) => {
  res.cookie('accessToken', accessToken, cookieOptions);
  res.cookie('refreshToken', refreshToken, cookieOptions);
};

const clearAuthCookies = (res: Response) => {
  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
};

// register
export const registerUser = async (
  req: Request<{}, {}, RegisterInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, password } = (req.validated?.body ??
      req.body) as RegisterInput;
    const user = await authServices.register({
      name,
      email,
      password,
    });

    return res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

// login
export const loginUser = async (
  req: Request<{}, {}, LoginInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, password } = (req.validated?.body ?? req.body) as LoginInput;
    const session = await authServices.login({ email, password });
    setAuthCookies(res, session.accessToken, session.refreshToken);

    return res.status(200).json({
      message: 'Login berhasil',
    });
  } catch (error) {
    next(error);
  }
};

// refresh — perpanjang sesi tanpa login ulang
export const refreshUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const session = await authServices.refreshSession(
      req.cookies?.refreshToken as string | undefined
    );
    setAuthCookies(res, session.accessToken, session.refreshToken);
    return res.status(200).json({ message: 'Sesi diperbarui' });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
};

// me
export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await authServices.me(req.user!.id);
    return res.json(user);
  } catch (error) {
    next(error);
  }
};

// update profile (nama, bio, avatar)
export const updateMe = async (
  req: Request<{}, {}, UpdateProfileInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await authServices.updateMe(
      req.user!.id,
      (req.validated?.body ?? req.body) as UpdateProfileInput
    );
    return res.json(user);
  } catch (error) {
    next(error);
  }
};

// logout
export const logoutUser = async (req: Request, res: Response) => {
  await authServices.revokeRefreshToken(
    req.cookies?.refreshToken as string | undefined
  );
  clearAuthCookies(res);

  return res.status(200).json({
    message: 'Logout berhasil',
  });
};
