export type SupportedLanguage = 'ta' | 'en' | 'hi';

export interface HealthResponse {
  status: 'ok';
  service: string;
  timestamp: string;
  environment: string;
  supabaseConfigured: boolean;
  supportedLanguages: SupportedLanguage[];
}

