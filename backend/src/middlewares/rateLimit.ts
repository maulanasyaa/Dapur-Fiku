import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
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
// ipKeyGenerator menormalkan IPv6 (menghindari warning & akurat).
const keyGenerator = (req: Request) =>
  req.user?.id ?? ipKeyGenerator(req.ip ?? 'anonymous') ?? 'anonymous';

export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  // Sangat tinggi: banyak tester (akun bersama) selama masa uji.
  // Tetap melindungi dari loop tak terkendali.
  limit: 20000,
  keyGenerator,
});

export const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 20,
});
