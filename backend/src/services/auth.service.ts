import argon2 from 'argon2';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { LoginInput, RegisterInput, UpdateProfileInput } from '../types/auth.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
  type AuthUser,
} from '../utils/tokens.js';

const REFRESH_MS =
  Number(env.REFRESH_TOKEN_DAYS) * 24 * 60 * 60 * 1000;

export const register = async ({
  name,
  email,
  password,
}: RegisterInput): Promise<AuthUser> => {
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const exists = await db.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (exists) throw new ApiError(409, 'Email sudah terdaftar');

  const passwordHash = await argon2.hash(password);
  const created = await db.user.create({
    data: { name: normalizedName, email: normalizedEmail, passwordHash },
  });
  return { id: created.id, role: created.role };
};

// Buat refresh token baru (raw dikembalikan ke klien, hash disimpan).
const issueRefreshToken = async (userId: string): Promise<string> => {
  const raw = generateRefreshToken();
  await db.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + REFRESH_MS),
    },
  });
  return raw;
};

export const login = async ({
  email,
  password,
}: LoginInput): Promise<{ accessToken: string; refreshToken: string }> => {
  const user = await db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  const valid = user && (await argon2.verify(user.passwordHash, password));
  if (!valid) throw new ApiError(401, 'Email atau password salah');

  const accessToken = signAccessToken({ id: user.id, role: user.role });
  const refreshToken = await issueRefreshToken(user.id);
  return { accessToken, refreshToken };
};

// Tukar refresh token lama dengan yang baru (rotasi), sekaligus access token.
export const refreshSession = async (
  raw: string | undefined
): Promise<{ accessToken: string; refreshToken: string }> => {
  if (!raw) throw new ApiError(401, 'Sesi berakhir, silakan masuk lagi');

  const stored = await db.refreshToken.findUnique({
    where: { tokenHash: hashToken(raw) },
    include: { user: { select: { id: true, role: true } } },
  });
  if (!stored) throw new ApiError(401, 'Sesi berakhir, silakan masuk lagi');

  if (stored.expiresAt < new Date()) {
    await db.refreshToken.delete({ where: { id: stored.id } });
    throw new ApiError(401, 'Sesi berakhir, silakan masuk lagi');
  }

  // Rotasi: hapus token lama, terbitkan yang baru.
  await db.refreshToken.delete({ where: { id: stored.id } });
  const accessToken = signAccessToken({
    id: stored.user.id,
    role: stored.user.role,
  });
  const refreshToken = await issueRefreshToken(stored.user.id);
  return { accessToken, refreshToken };
};

export const revokeRefreshToken = async (raw?: string) => {
  if (!raw) return;
  await db.refreshToken.deleteMany({
    where: { tokenHash: hashToken(raw) },
  });
};

export const me = async (id: string) => {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      bio: true,
      avatar: true,
    },
  });
  if (!user) throw new ApiError(404, 'User tidak ditemukan');
  return user;
};

export const updateMe = async (id: string, input: UpdateProfileInput) => {
  const user = await db.user.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      bio: input.bio === undefined ? undefined : input.bio,
      avatar: input.avatar === undefined ? undefined : input.avatar,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      bio: true,
      avatar: true,
    },
  });
  return user;
};
