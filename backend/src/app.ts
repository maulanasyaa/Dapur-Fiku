import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { requestId } from './middlewares/requestId.js';
import { apiLimiter } from './middlewares/rateLimit.js';
import { notFound, errorHandler } from './middlewares/error.js';

const app = express();

if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

morgan.token('id', (req: Request) => req.id ?? '');
const logFormat =
  env.NODE_ENV === 'production'
    ? ':id :remote-addr :method :url :status :res[content-length] - :response-time ms'
    : 'dev';

app.use(requestId);
if (env.NODE_ENV !== 'test') {
  app.use(
    morgan(logFormat, { skip: (req: Request) => req.path === '/health' })
  );
}

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
