import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { loadPlantNetConfig } from '../../../config/plantnet.config';
import { validateImageFileOrThrow } from '../../../infrastructure/storage/image-upload.validator';
import type {
  IdentifyPlantRequest,
  PlantIdentificationCandidate,
  PlantIdentificationResult,
  PlantIdentifierPort,
} from '../contracts/plant-identifier.port';

interface PlantNetRawSpecies {
  scientificNameWithoutAuthor?: unknown;
  scientificName?: unknown;
  commonNames?: unknown;
  family?: { scientificNameWithoutAuthor?: unknown; scientificName?: unknown };
  genus?: { scientificNameWithoutAuthor?: unknown; scientificName?: unknown };
}

interface PlantNetRawResult {
  score?: unknown;
  species?: PlantNetRawSpecies;
}

interface PlantNetRawResponse {
  results?: unknown;
}

const MAX_ALTERNATIVES = 3;
const ALLOWED_PLANTNET_EXTENSIONS = new Set(['.jpg', '.png']);

/**
 * Integrates with Pl@ntNet API v2 (/v2/identify/{project}) using native fetch and FormData.
 */
@Injectable()
export class PlantNetPlantIdentifierService implements PlantIdentifierPort {
  private readonly logger = new Logger(PlantNetPlantIdentifierService.name);

  async identify(
    request: IdentifyPlantRequest,
  ): Promise<PlantIdentificationResult> {
    const config = loadPlantNetConfig();
    if (!config.apiKey) {
      throw new ServiceUnavailableException(
        'Plant identification service is not configured',
      );
    }

    const extension = validateImageFileOrThrow(request.image);
    if (!ALLOWED_PLANTNET_EXTENSIONS.has(extension)) {
      throw new BadRequestException(
        'Pl@ntNet identification supports only JPG and PNG images',
      );
    }

    const endpoint = new URL(
      `${config.baseUrl}/identify/${encodeURIComponent(config.defaultProject)}`,
    );
    endpoint.searchParams.set('api-key', config.apiKey);
    endpoint.searchParams.set('lang', request.lang || config.defaultLang);

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(request.image.buffer)], {
      type: request.image.mimetype.toLowerCase(),
    });
    formData.append('images', blob, `plant${extension}`);
    formData.append('organs', request.organ ?? 'auto');

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(config.timeoutMs),
      });
    } catch (error) {
      if (this.isTimeoutError(error)) {
        throw new GatewayTimeoutException(
          'Plant identification service timed out',
        );
      }

      this.logger.warn('Pl@ntNet network error while identifying plant');
      throw new ServiceUnavailableException(
        'Plant identification service is currently unavailable',
      );
    }

    if (response.status === 404) {
      return this.buildEmptyResult();
    }

    if (response.status === 429) {
      throw new ServiceUnavailableException(
        'Plant identification quota exceeded. Please try again later',
      );
    }

    if (response.status === 401 || response.status === 403) {
      this.logger.error(
        `Pl@ntNet authentication/authorization failed with status ${response.status}`,
      );
      throw new ServiceUnavailableException(
        'Plant identification service authentication failed',
      );
    }

    if (response.status === 400 || response.status === 415) {
      throw new BadRequestException(
        'Image could not be processed by the plant identification service',
      );
    }

    if (!response.ok) {
      this.logger.warn(`Pl@ntNet returned HTTP ${response.status}`);
      throw new BadGatewayException(
        'Plant identification provider returned an unexpected error',
      );
    }

    let payload: PlantNetRawResponse;
    try {
      payload = (await response.json()) as PlantNetRawResponse;
    } catch {
      throw new BadGatewayException(
        'Plant identification provider returned an invalid response',
      );
    }

    return this.mapResponse(payload);
  }

  private mapResponse(payload: PlantNetRawResponse): PlantIdentificationResult {
    const rawResults = Array.isArray(payload?.results)
      ? (payload.results as PlantNetRawResult[])
      : [];

    const candidates = rawResults
      .map((item) => this.mapCandidate(item))
      .filter(
        (candidate) =>
          candidate.popularName !== null || candidate.scientificName !== null,
      );

    if (candidates.length === 0) {
      return this.buildEmptyResult();
    }

    const [best, ...rest] = candidates;

    return {
      provider: 'plantnet',
      identified: true,
      popularName: best.popularName,
      commonNames: best.commonNames,
      scientificName: best.scientificName,
      scientificNameWithAuthor: best.scientificNameWithAuthor,
      family: best.family,
      genus: best.genus,
      score: best.score,
      // Pl@ntNet v2 returns taxonomic data only; care instructions are enriched downstream.
      careGuidance: null,
      careRecommendation: null,
      alternatives: rest.slice(0, MAX_ALTERNATIVES),
    };
  }

  private mapCandidate(raw: PlantNetRawResult): PlantIdentificationCandidate {
    const species = raw?.species ?? {};
    const commonNames = Array.isArray(species.commonNames)
      ? species.commonNames
          .filter((name): name is string => typeof name === 'string')
          .map((name) => name.trim())
          .filter(Boolean)
      : [];

    const scientificNameWithoutAuthor = this.asNonEmptyString(
      species.scientificNameWithoutAuthor,
    );
    const scientificNameWithAuthor = this.asNonEmptyString(
      species.scientificName,
    );

    const family =
      this.asNonEmptyString(species.family?.scientificNameWithoutAuthor) ??
      this.asNonEmptyString(species.family?.scientificName);

    const genus =
      this.asNonEmptyString(species.genus?.scientificNameWithoutAuthor) ??
      this.asNonEmptyString(species.genus?.scientificName);

    const score =
      typeof raw?.score === 'number' && Number.isFinite(raw.score)
        ? Number(raw.score.toFixed(4))
        : null;

    return {
      popularName: commonNames[0] ?? null,
      commonNames,
      scientificName: scientificNameWithoutAuthor ?? scientificNameWithAuthor,
      scientificNameWithAuthor,
      family,
      genus,
      score,
    };
  }

  private buildEmptyResult(): PlantIdentificationResult {
    return {
      provider: 'plantnet',
      identified: false,
      popularName: null,
      commonNames: [],
      scientificName: null,
      scientificNameWithAuthor: null,
      family: null,
      genus: null,
      score: null,
      careGuidance: null,
      careRecommendation: null,
      alternatives: [],
    };
  }

  private asNonEmptyString(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private isTimeoutError(error: unknown): boolean {
    return (
      error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'AbortError')
    );
  }
}
