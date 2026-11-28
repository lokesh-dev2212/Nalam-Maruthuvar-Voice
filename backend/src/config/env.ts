import dotenv from 'dotenv';

dotenv.config();

export interface AppEnv {
  nodeEnv: string;
  port: number;
  corsOrigin: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  aiProvider: string;
  aiApiKey: string;
  speechProvider: string;
  speechApiKey: string;
}

/**
 * Loads environment variables with safe defaults so the server can boot
 * without a .env file or external API credentials during local/Docker startup.
 */
export const env: AppEnv = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  aiProvider: process.env.AI_PROVIDER || 'placeholder',
  aiApiKey: process.env.AI_API_KEY || '',
  speechProvider: process.env.SPEECH_PROVIDER || 'placeholder',
  speechApiKey: process.env.SPEECH_API_KEY || '',
};

