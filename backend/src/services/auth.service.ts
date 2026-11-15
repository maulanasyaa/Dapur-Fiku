import argon2 from 'argon2';
import { db } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { signAccessToken, type AuthUser } from '../utils/tokens.js';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

export const register = async ({
  name,
  email,
  password,
}: RegisterInput): Promise<AuthUser> => {
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) throw new ApiError(409, 'Email sudah terdaftar');

  const passwordHash = await argon2.hash(password);
  const created = await db.user.create({
    data: { name, email, passwordHash },
  });
  return { id: created.id, role: created.role };
};

export const login = async ({
  email,
  password,
}: LoginInput): Promise<{ accessToken: string }> => {
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  const valid = user && (await argon2.verify(user.passwordHash, password));
  if (!valid) throw new ApiError(401, 'Email atau password salah');

  return { accessToken: signAccessToken({ id: user.id, role: user.role }) };
};
