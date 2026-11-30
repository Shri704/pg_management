import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { ApiResponseHelper } from './utils/apiResponse.js';

export const app = express();

// Security & utility middlewares
app.use(helmet());

// Allow CORS for Vercel frontend, local development, and configured origins
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.endsWith('.vercel.app') ||
        origin.endsWith('.onrender.com') ||
        env.CORS_ORIGIN === '*' ||
        env.CORS_ORIGIN.split(',').some((o) => o.trim() === origin)
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/health', (_req, res) => {
  return ApiResponseHelper.success(res, {
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// Mount consolidated API router on both /api/v1 and root /
app.use('/api/v1', apiRouter);
app.use('/', apiRouter);

// 404 handler
app.use((_req, res) => {
  return ApiResponseHelper.notFound(res, 'Endpoint not found');
});

// Centralized error handler
app.use(errorHandler);
