import type { NextFunction, Request, Response } from 'express';
import * as authServices from '../services/auth.service.js';
import { LoginInput, RegisterInput } from '../types/auth.js';

// register
export const registerUser = async (
  req: Request<{}, {}, RegisterInput>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, password } = req.body;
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
    const { email, password } = req.body;
    const user = await authServices.login({ email, password });
    res.cookie('accessToken', user.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return res.status(200).json({
      message: 'Login berhasil',
    });
  } catch (error) {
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

// logout
export const logoutUser = (_req: Request, res: Response) => {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });

  return res.status(200).json({
    message: 'Logout berhasil',
  });
};
