import type { SupportedLanguage } from '../../types/language';

export interface CompanionRequest {
  message: string;
  language: SupportedLanguage;
  sessionId?: string;
}

export interface CompanionResponse {
  reply: string;
  language: SupportedLanguage;
  isPlaceholder: boolean;
}

export interface CompanionClient {
  sendQuery(request: CompanionRequest): Promise<CompanionResponse>;
}

/**
 * Placeholder AI companion client for future end-to-end healthcare flow.
 */
export class PlaceholderCompanionClient implements CompanionClient {
  async sendQuery(request: CompanionRequest): Promise<CompanionResponse> {
    return {
      reply: '',
      language: request.language,
      isPlaceholder: true,
    };
  }
}

export const companionClient: CompanionClient = new PlaceholderCompanionClient();

