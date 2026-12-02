import { z } from 'zod';

export const registerUserSchema = z.object({
  body: z.object({
    name: z
      .string('Nama wajib diisi')
      .trim()
      .min(3, 'Minimal 3 karakter')
      .max(50, 'Maksimal 50 karakter'),
    email: z.email('Email tidak valid'),
    password: z.string('Password wajib diisi').min(6, 'Minimal 6 karakter'),
  }),
});

export const loginUserSchema = z.object({
  body: z.object({
    email: z.email('Email tidak valid'),
    password: z.string('Password wajib diisi'),
  }),
});
