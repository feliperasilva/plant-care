import { MetricsService } from './metrics.service';

describe('MetricsService', () => {
  it('records HTTP request counters and histograms in Prometheus format', async () => {
    const service = new MetricsService();
    service.onModuleInit();

    service.observeHttpRequest({
      method: 'GET',
      route: '/api/health',
      statusCode: 200,
      durationSeconds: 0.012,
    });

    const output = await service.getMetrics();

    expect(service.getContentType()).toContain('text/plain');
    expect(output).toContain(
      'http_requests_total{method="GET",route="/api/health",status_code="200"} 1',
    );
    expect(output).toContain('http_request_duration_seconds_bucket');
  });
});
