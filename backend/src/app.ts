import cookieParser from 'cookie-parser';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/error.js';
import { requestId } from './middlewares/requestId.js';
import routes from './routes/index.js';

const app = express();

// Express berada di balik proxy (Nginx saat production; vite dev + Funnel
// saat testing). Perlu dipercayai agar IP asli & rate-limit akurat.
app.set('trust proxy', 1);

// Definisikan token ':id' untuk logging (requestId dari middleware).
morgan.token('id', (req: Request) => req.id ?? '');
const logFormat =
  env.NODE_ENV === 'production'
    ? ':id :remote-addr :method :url :status :res[content-length] - :response-time ms'
    : 'dev';

// --- Middleware global (dipasang ke SEMUA request) ---

// Beri setiap request ID unik (untuk tracing log).
app.use(requestId);

// Catat tiap request (logging). Dilewati saat test & untuk /health.
if (env.NODE_ENV !== 'test') {
  app.use(
    morgan(logFormat, { skip: (req: Request) => req.path === '/health' })
  );
}

// Keamanan header HTTP (CSP, X-Frame-Options, dll).
app.use(helmet());

// Izinkan frontend dari origin tertentu memanggil API ini.
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);

// Baca body JSON dari request (maksimal 10kb).
app.use(express.json({ limit: '10kb' }));

// Baca cookie dari request.
app.use(cookieParser());

// Endpoint sederhana untuk cek server hidup.
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Semua route dipasang di prefix /api/v1, dengan rate limiter.
app.use('/api/v1', routes);

// --- Static frontend (produksi) ---
// Di produksi backend melayani hasil build frontend (frontend/dist) sehingga
// FE dan API satu origin. Di development/CI folder ini biasanya tidak ada,
// jadi middleware ini dilewati.
const frontendDist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../frontend/dist'
);
if (env.NODE_ENV === 'production' && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  // SPA fallback: semua GET yang bukan API dikembalikan ke index.html
  // agar client-side routing bekerja (refresh di path dalam).
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/v1')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Jika tidak ada route yang cocok -> 404.
app.use(notFound);

// Tangkap semua error dan kirim response error yang rapi.
app.use(errorHandler);

export default app;
