import cookieParser from 'cookie-parser';
import cors from 'cors';
import type { Request, Response } from 'express';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middlewares/error.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import { requestId } from './middlewares/requestId.js';
import routes from './routes/index.js';

const app = express();

// Saat production, Express berada di balik proxy (mis. Nginx).
// Ini memberi tahu Express agar mempercayai header proxy untuk mendapatkan IP asli.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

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
app.use('/api/v1', apiLimiter, routes);

// Jika tidak ada route yang cocok -> 404.
app.use(notFound);

// Tangkap semua error dan kirim response error yang rapi.
app.use(errorHandler);

export default app;
