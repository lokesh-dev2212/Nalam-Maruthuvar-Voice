import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import apiRouter from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));

  app.use('/api', apiRouter);

  app.get('/', (_req, res) => {
    res.json({
      name: 'Nalam Maruthuvar Voice API',
      health: '/api/health',
    });
  });

  return app;
}

