import { Router, type Request, type Response } from 'express';
import { env } from '../config/env.js';
import { isSupabaseConfigured } from '../config/supabase.js';
import type { HealthResponse } from '../types/common.js';

const healthRouter = Router();

healthRouter.get('/', (_req: Request, res: Response) => {
  const payload: HealthResponse = {
    status: 'ok',
    service: 'nalam-maruthuvar-backend',
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    supabaseConfigured: isSupabaseConfigured(),
    supportedLanguages: ['ta', 'en', 'hi'],
  };

  res.status(200).json(payload);
});

export default healthRouter;

