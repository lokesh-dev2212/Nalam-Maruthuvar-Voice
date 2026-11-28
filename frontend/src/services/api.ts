import type { SupportedLanguage } from '../types/language';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  timestamp: string;
  environment: string;
  supabaseConfigured: boolean;
  supportedLanguages: SupportedLanguage[];
}

export async function checkBackendHealth(): Promise<HealthCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return (await response.json()) as HealthCheckResponse;
}

