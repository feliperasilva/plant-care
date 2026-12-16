import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { loadGeminiConfig } from '../../../config/gemini.config';
import type {
  PlantCareRecommendation,
  PlantCareRecommendationRequest,
} from '../contracts/plant-care-advisor.port';

const geminiCareResponseSchema = z.object({
  watering: z.object({
    intervalDays: z.coerce.number().int().min(1).max(90),
    summary: z.string().trim().min(5).max(400),
  }),
  light: z.object({
    level: z.enum([
      'FULL_SUN',
      'PARTIAL_SHADE',
      'INDIRECT_BRIGHT',
      'LOW_LIGHT',
    ]),
    summary: z.string().trim().min(5).max(400),
  }),
  recommendedEnvironment: z.enum(['INDOOR', 'OUTDOOR', 'BOTH']),
  fertilizing: z.object({
    intervalDays: z.coerce.number().int().min(7).max(365).nullable(),
    summary: z.string().trim().min(5).max(400),
  }),
  pruning: z.object({
    summary: z.string().trim().min(5).max(400),
  }),
  rainSensitive: z.boolean(),
  warnings: z.array(z.string().trim().min(2).max(240)).max(5),
  summary: z.string().trim().min(10).max(500),
});

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: unknown;
      }>;
    };
  }>;
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'watering',
    'light',
    'recommendedEnvironment',
    'fertilizing',
    'pruning',
    'rainSensitive',
    'warnings',
    'summary',
  ],
  properties: {
    watering: {
      type: 'OBJECT',
      required: ['intervalDays', 'summary'],
      properties: {
        intervalDays: { type: 'INTEGER' },
        summary: { type: 'STRING' },
      },
    },
    light: {
      type: 'OBJECT',
      required: ['level', 'summary'],
      properties: {
        level: {
          type: 'STRING',
          enum: ['FULL_SUN', 'PARTIAL_SHADE', 'INDIRECT_BRIGHT', 'LOW_LIGHT'],
        },
        summary: { type: 'STRING' },
      },
    },
    recommendedEnvironment: {
      type: 'STRING',
      enum: ['INDOOR', 'OUTDOOR', 'BOTH'],
    },
    fertilizing: {
      type: 'OBJECT',
      required: ['intervalDays', 'summary'],
      properties: {
        intervalDays: { type: 'INTEGER', nullable: true },
        summary: { type: 'STRING' },
      },
    },
    pruning: {
      type: 'OBJECT',
      required: ['summary'],
      properties: {
        summary: { type: 'STRING' },
      },
    },
    rainSensitive: { type: 'BOOLEAN' },
    warnings: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    summary: { type: 'STRING' },
  },
} as const;

/**
 * Queries Gemini API (Structured JSON Output) as a fallback when a plant species
 * is not present in the local curated catalog.
 */
@Injectable()
export class GeminiPlantCareAdvisorService {
  private readonly logger = new Logger(GeminiPlantCareAdvisorService.name);

  async recommend(
    request: PlantCareRecommendationRequest,
  ): Promise<PlantCareRecommendation | null> {
    const config = loadGeminiConfig();
    if (!config.apiKey) {
      return null;
    }

    const plantLabel =
      request.scientificName?.trim() || request.popularName?.trim();
    if (!plantLabel) {
      return null;
    }

    const endpoint = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`;
    const prompt = this.buildPrompt(request);

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        }),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
    } catch (error) {
      if (this.isTimeoutError(error)) {
        this.logger.warn('Gemini plant care request timed out');
      } else {
        this.logger.warn('Gemini network error while fetching plant care');
      }
      return null;
    }

    if (response.status === 429) {
      this.logger.warn('Gemini API quota/rate limit reached (429)');
      return null;
    }

    if (response.status === 401 || response.status === 403) {
      this.logger.error(
        `Gemini authentication/authorization failed with status ${response.status}`,
      );
      return null;
    }

    if (!response.ok) {
      this.logger.warn(`Gemini API returned HTTP ${response.status}`);
      return null;
    }

    let payload: GeminiGenerateContentResponse;
    try {
      payload = (await response.json()) as GeminiGenerateContentResponse;
    } catch {
      this.logger.warn('Gemini API returned invalid JSON envelope');
      return null;
    }

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      this.logger.warn('Gemini API returned empty candidate text');
      return null;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      this.logger.warn('Gemini API candidate text was not valid JSON');
      return null;
    }

    const validation = geminiCareResponseSchema.safeParse(parsedJson);
    if (!validation.success) {
      this.logger.warn('Gemini API JSON response failed schema validation');
      return null;
    }

    return {
      ...validation.data,
      source: 'gemini',
      matchLevel: 'SPECIES',
    };
  }

  private buildPrompt(request: PlantCareRecommendationRequest): string {
    const language = request.lang?.trim() || 'pt';
    const languageInstruction = language.toLowerCase().startsWith('pt')
      ? 'Portuguese (Brazil)'
      : `language code "${language}"`;

    const taxonomyLines = [
      request.scientificName
        ? `Scientific name: ${request.scientificName.trim()}`
        : null,
      request.popularName ? `Common name: ${request.popularName.trim()}` : null,
      request.genus ? `Genus: ${request.genus.trim()}` : null,
      request.family ? `Family: ${request.family.trim()}` : null,
    ].filter(Boolean);

    return [
      'You are an experienced botanist and gardening assistant for a mobile app.',
      `Provide practical, accurate plant care recommendations written in ${languageInstruction}.`,
      'Keep summaries concise, beginner-friendly, and realistic for home cultivation.',
      'Set rainSensitive to true if the plant is prone to root rot or damage under frequent/heavy rain.',
      'Include up to 3 important warnings (e.g. pet toxicity, overwatering risk, direct sun burn) when applicable.',
      '',
      'Plant details:',
      ...taxonomyLines,
    ].join('\n');
  }

  private isTimeoutError(error: unknown): boolean {
    return (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    );
  }
}
