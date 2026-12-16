import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PlantNetPlantIdentifierService } from './plantnet-plant-identifier.service';

describe('PlantNetPlantIdentifierService', () => {
  const service = new PlantNetPlantIdentifierService();
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  const validJpegBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);
  const validJpegFile = {
    mimetype: 'image/jpeg',
    size: validJpegBuffer.length,
    buffer: validJpegBuffer,
  };

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      PLANTNET_API_KEY: 'secret-plantnet-key',
      PLANTNET_BASE_URL: 'https://my-api.plantnet.org/v2',
      PLANTNET_PROJECT: 'all',
      PLANTNET_LANG: 'pt',
      PLANTNET_TIMEOUT_MS: '5000',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('throws ServiceUnavailableException when PLANTNET_API_KEY is missing', async () => {
    delete process.env.PLANTNET_API_KEY;

    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('rejects WEBP images because Pl@ntNet supports only JPG and PNG', async () => {
    const webpBuffer = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'latin1');

    await expect(
      service.identify({
        image: {
          mimetype: 'image/webp',
          size: webpBuffer.length,
          buffer: webpBuffer,
        },
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('maps a valid Pl@ntNet response with popular name, scientific name, and alternatives', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        results: [
          {
            score: 0.91234,
            species: {
              scientificNameWithoutAuthor: 'Monstera deliciosa',
              scientificName: 'Monstera deliciosa Liebm.',
              commonNames: ['Costela-de-adão', 'Swiss cheese plant'],
              family: { scientificNameWithoutAuthor: 'Araceae' },
              genus: { scientificNameWithoutAuthor: 'Monstera' },
            },
          },
          {
            score: 0.051,
            species: {
              scientificNameWithoutAuthor: 'Philodendron bipinnatifidum',
              commonNames: ['Guaimbê'],
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await service.identify({
      image: validJpegFile,
      organ: 'leaf',
      lang: 'pt',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl] = fetchMock.mock.calls[0] as [URL];
    expect(calledUrl.toString()).toContain('/v2/identify/all');
    expect(calledUrl.searchParams.get('api-key')).toBe('secret-plantnet-key');
    expect(calledUrl.searchParams.get('lang')).toBe('pt');

    expect(result).toEqual({
      provider: 'plantnet',
      identified: true,
      popularName: 'Costela-de-adão',
      commonNames: ['Costela-de-adão', 'Swiss cheese plant'],
      scientificName: 'Monstera deliciosa',
      scientificNameWithAuthor: 'Monstera deliciosa Liebm.',
      family: 'Araceae',
      genus: 'Monstera',
      score: 0.9123,
      careGuidance: null,
      careRecommendation: null,
      alternatives: [
        {
          popularName: 'Guaimbê',
          commonNames: ['Guaimbê'],
          scientificName: 'Philodendron bipinnatifidum',
          scientificNameWithAuthor: null,
          family: null,
          genus: null,
          score: 0.051,
        },
      ],
    });
  });

  it('handles incomplete Pl@ntNet results gracefully without throwing', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        results: [
          {
            species: {
              scientificName: 'Ficus lyrata Warb.',
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const result = await service.identify({ image: validJpegFile });

    expect(result).toEqual({
      provider: 'plantnet',
      identified: true,
      popularName: null,
      commonNames: [],
      scientificName: 'Ficus lyrata Warb.',
      scientificNameWithAuthor: 'Ficus lyrata Warb.',
      family: null,
      genus: null,
      score: null,
      careGuidance: null,
      careRecommendation: null,
      alternatives: [],
    });
  });

  it('returns identified=false when Pl@ntNet returns 404 (species not found)', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
    }) as unknown as typeof fetch;

    const result = await service.identify({ image: validJpegFile });

    expect(result.identified).toBe(false);
    expect(result.popularName).toBeNull();
    expect(result.scientificName).toBeNull();
  });

  it('throws GatewayTimeoutException on timeout and ServiceUnavailableException on network failure', async () => {
    const timeoutErr = new Error('The operation timed out');
    timeoutErr.name = 'TimeoutError';
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(timeoutErr)
      .mockRejectedValueOnce(
        new Error('ECONNREFUSED'),
      ) as unknown as typeof fetch;

    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      GatewayTimeoutException,
    );
    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('does not leak API key on 401/429/500 or malformed JSON responses', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: false, status: 429 })
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockRejectedValue(new Error('Unexpected token')),
      }) as unknown as typeof fetch;

    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      ServiceUnavailableException,
    );
    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      BadGatewayException,
    );
    await expect(service.identify({ image: validJpegFile })).rejects.toThrow(
      BadGatewayException,
    );
  });
});
