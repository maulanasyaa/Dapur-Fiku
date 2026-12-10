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

// Pertanyaan ke Asisten Tanya — bentuk input sama dengan extract.
export const predictSchema = z.object({
  body: z.object({
    text: z
      .string('Teks wajib diisi')
      .trim()
      .min(1, 'Teks wajib diisi')
      .max(500, 'Teks maksimal 500 karakter'),
  }),
});

export const summaryHistorySchema = z.object({
  query: z.object({
    limit: z.coerce
      .number('limit harus berupa angka')
      .int('limit harus bilangan bulat')
      .min(1, 'limit minimal 1')
      .max(100, 'limit maksimal 100')
      .default(20),
  }),
});

export const summarySchema = z.object({
  body: z
    .object({
      periodLabel: z.string().trim().max(100).optional(),
      startDate: z.iso.date('Tanggal harus berformat YYYY-MM-DD').optional(),
      endDate: z.iso.date('Tanggal harus berformat YYYY-MM-DD').optional(),
    })
    .refine(
      ({ startDate, endDate }) =>
        !startDate || !endDate || startDate <= endDate,
      { message: 'startDate tidak boleh melebihi endDate', path: ['startDate'] }
    ),
});
