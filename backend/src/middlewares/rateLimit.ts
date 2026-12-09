import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak request, coba lagi nanti yaa!',
  },
};

// Di balik proxy/Funnel, semua klien terlihat dari satu IP.
// Rate limit per user (userId) saat login; fallback IP untuk anonim.
const keyGenerator = (req: Request) =>
  req.user?.id ?? req.ip ?? 'anonymous';

export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  // Tinggi: banyak tester berbagi satu akun dev; per-user counting sudah
  // mencegah satu IP menguras kuota, tapi akun bersama butuh ruang ekstra.
  limit: 2000,
  keyGenerator,
});

export const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 20,
});
