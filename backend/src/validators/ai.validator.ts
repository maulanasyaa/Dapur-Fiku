import { z } from 'zod';

export const extractSchema = z.object({
  body: z.object({
    text: z
      .string('Teks wajib diisi')
      .trim()
      .min(1, 'Teks wajib diisi')
      .max(500, 'Teks maksimal 500 karakter'),
  }),
});
