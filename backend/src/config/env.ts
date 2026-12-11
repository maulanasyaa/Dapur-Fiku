import 'dotenv/config';
import { z } from 'zod';

const schema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(20),
    JWT_EXPIRES_IN: z.string().default('15m'),
    REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),
    CORS_ORIGIN: z.string().min(1),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    // URL service AI (FastAPI). Garis miring di akhir dibuang agar tidak jadi "//extract".
    AI_SERVICE_URL: z
      .url('AI_SERVICE_URL harus berupa URL, mis. http://127.0.0.1:8000')
      .transform((url) => url.replace(/\/+$/, ''))
      .optional(),
    // Kunci bersama ke AI service (header X-AI-Service-Key). Opsional;
    // jika kosong, backend tidak mengirim header (service tetap terbuka).
    AI_SERVICE_KEY: z.string().min(8).optional(),
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.AI_SERVICE_URL, {
    // Di production jangan diam-diam memanggil localhost: gagal start dengan pesan jelas.
    message: 'AI_SERVICE_URL wajib diisi di production',
    path: ['AI_SERVICE_URL'],
  });

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Env tidak valid:\n' + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = {
  ...parsed.data,
  AI_SERVICE_URL: parsed.data.AI_SERVICE_URL ?? 'http://127.0.0.1:8000',
};
