import { GeminiPlantCareAdvisorService } from './gemini-plant-care-advisor.service';

describe('GeminiPlantCareAdvisorService', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      GEMINI_API_KEY: 'test-gemini-key',
      GEMINI_MODEL: 'gemini-3.5-flash-lite',
      GEMINI_BASE_URL: 'https://generativelanguage.googleapis.com/v1beta',
      GEMINI_TIMEOUT_MS: '5000',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns null without calling fetch when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new GeminiPlantCareAdvisorService();
    const result = await service.recommend({
      scientificName: 'Calathea orbifolia',
      lang: 'pt',
    });

    expect(result).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('parses and validates structured Gemini care recommendation', async () => {
    const validPayload = {
      watering: {
        intervalDays: 5,
        summary: 'Mantenha o solo levemente úmido, regando a cada 5 dias.',
      },
      light: {
        level: 'INDIRECT_BRIGHT',
        summary: 'Prefere luz indireta brilhante sem sol forte.',
      },
      recommendedEnvironment: 'INDOOR',
      fertilizing: {
        intervalDays: 30,
        summary: 'Adube mensalmente na primavera e verão.',
      },
      pruning: {
        summary: 'Remova folhas secas na base.',
      },
      rainSensitive: false,
      warnings: ['Evite ar seco e água com excesso de cloro.'],
      summary:
        'Calathea orbifolia: luz indireta, solo levemente úmido (~5 dias) e boa umidade do ar.',
    };

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(validPayload) }],
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new GeminiPlantCareAdvisorService();
    const result = await service.recommend({
      scientificName: 'Calathea orbifolia',
      popularName: 'Maranta-redonda',
      family: 'Marantaceae',
      lang: 'pt',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, requestInit] = fetchMock.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(calledUrl).toContain(
      '/models/gemini-3.5-flash-lite:generateContent',
    );
    expect(
      (requestInit.headers as Record<string, string>)['x-goog-api-key'],
    ).toBe('test-gemini-key');

    expect(result).toEqual({
      ...validPayload,
      source: 'gemini',
      matchLevel: 'SPECIES',
    });
  });

  it('returns null gracefully on HTTP 429 rate limit or invalid JSON schema', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ invalid: true }) }],
              },
            },
          ],
        }),
      }) as unknown as typeof fetch;

    const service = new GeminiPlantCareAdvisorService();

    await expect(
      service.recommend({ scientificName: 'Rare plantus' }),
    ).resolves.toBeNull();
    await expect(
      service.recommend({ scientificName: 'Rare plantus' }),
    ).resolves.toBeNull();
  });

  it('returns null gracefully on timeout or network error', async () => {
    const timeoutErr = new Error('Timed out');
    timeoutErr.name = 'TimeoutError';
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(timeoutErr)
      .mockRejectedValueOnce(new Error('ECONNRESET')) as unknown as typeof fetch;

    const service = new GeminiPlantCareAdvisorService();

    await expect(
      service.recommend({ scientificName: 'Rare plantus' }),
    ).resolves.toBeNull();
    await expect(
      service.recommend({ scientificName: 'Rare plantus' }),
    ).resolves.toBeNull();
  });
});
