import { z } from 'zod';

export const registerUserSchema = z.object({
  body: z.object({
    name: z
      .string('Nama wajib diisi')
      .trim()
      .min(3, 'Minimal 3 karakter')
      .max(50, 'Maksimal 50 karakter'),
    email: z
      .string('Email wajib diisi')
      .trim()
      .toLowerCase()
      .pipe(z.email('Email tidak valid')),
    password: z.string('Password wajib diisi').min(6, 'Minimal 6 karakter'),
  }),
});

export const loginUserSchema = z.object({
  body: z.object({
    email: z
      .string('Email wajib diisi')
      .trim()
      .toLowerCase()
      .pipe(z.email('Email tidak valid')),
    password: z.string('Password wajib diisi').min(1, 'Password wajib diisi'),
  }),
});

export const updateUserProfileSchema = z.object({
  body: z
    .object({
      name: z
        .string('Nama tidak valid')
        .trim()
        .min(1, 'Nama tidak boleh kosong')
        .max(50, 'Maksimal 50 karakter')
        .optional(),
      bio: z
        .string()
        .trim()
        .max(500, 'Maksimal 500 karakter')
        .nullable()
        .optional(),
      avatar: z
        .string()
        .trim()
        .max(2000, 'Maksimal 2000 karakter')
        .nullable()
        .optional(),
    })
    .refine(
      (d) => d.name !== undefined || d.bio !== undefined || d.avatar !== undefined,
      { message: 'Tidak ada data yang diubah' }
    ),
});
