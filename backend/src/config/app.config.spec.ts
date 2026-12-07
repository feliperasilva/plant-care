import { loadAppConfig } from './app.config';

describe('loadAppConfig', () => {
  it('returns default values when environment variables are omitted', () => {
    const config = loadAppConfig({});

    expect(config).toEqual({
      nodeEnv: 'development',
      port: 3000,
      corsOrigins: true,
    });
  });

  it('parses valid NODE_ENV, PORT, and CORS_ORIGIN values', () => {
    const config = loadAppConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      CORS_ORIGIN: 'https://plantcare.app, http://localhost:8081',
    });

    expect(config).toEqual({
      nodeEnv: 'production',
      port: 8080,
      corsOrigins: ['https://plantcare.app', 'http://localhost:8081'],
    });
  });

  it('falls back to development when NODE_ENV is unrecognized', () => {
    const config = loadAppConfig({
      NODE_ENV: 'staging',
    });

    expect(config.nodeEnv).toBe('development');
  });

  it('throws when PORT is not a valid TCP port', () => {
    expect(() => loadAppConfig({ PORT: 'invalid' })).toThrow(
      'Invalid PORT value: "invalid"',
    );
    expect(() => loadAppConfig({ PORT: '70000' })).toThrow(
      'Invalid PORT value: "70000"',
    );
  });
});
