import { PrismaHealthIndicator } from './prisma-health.indicator';
import { PrismaService } from './prisma.service';

describe('PrismaHealthIndicator', () => {
  it('returns up when MySQL responds to SELECT 1', async () => {
    const mockPrisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ '1': 1 }]),
    } as unknown as PrismaService;

    const indicator = new PrismaHealthIndicator(mockPrisma);
    const result = await indicator.check();

    expect(result).toEqual({ name: 'mysql', status: 'up' });
  });

  it('returns down when MySQL query fails', async () => {
    const mockPrisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('Connection lost')),
    } as unknown as PrismaService;

    const indicator = new PrismaHealthIndicator(mockPrisma);
    const result = await indicator.check();

    expect(result).toEqual({ name: 'mysql', status: 'down' });
  });
});
