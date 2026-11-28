import type { SupportedLanguage } from '../../types/common.js';

export interface AssistantQuery {
  userText: string;
  language: SupportedLanguage;
  sessionId?: string;
}

export interface AssistantReply {
  replyText: string;
  language: SupportedLanguage;
  provider: string;
}

export interface HealthcareAssistantProvider {
  generateReply(query: AssistantQuery): Promise<AssistantReply>;
}

/**
 * Placeholder AI healthcare companion service for future LLM/triage integration.
 */
export class PlaceholderAssistantService implements HealthcareAssistantProvider {
  async generateReply(query: AssistantQuery): Promise<AssistantReply> {
    return {
      replyText: 'AI healthcare companion module is initialized and ready for integration.',
      language: query.language,
      provider: 'placeholder',
    };
  }
}

export const assistantService: HealthcareAssistantProvider = new PlaceholderAssistantService();

