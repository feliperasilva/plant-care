import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const createMockHost = (url = '/test', method = 'GET') => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ url, method }),
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  };

  it('formats HttpException errors without masking client validation messages', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createMockHost('/plants');

    filter.catch(new BadRequestException('Invalid plant name'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Invalid plant name',
        path: '/plants',
      }),
    );
  });

  it('hides internal details on unexpected errors', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createMockHost('/crash');

    filter.catch(new Error('Database connection string leaked'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
        path: '/crash',
      }),
    );
  });
});
