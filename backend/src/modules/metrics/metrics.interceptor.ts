import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { MetricsService } from './metrics.service';

const NANOSECONDS_PER_SECOND = 1e9;
const METRICS_PATH = '/api/metrics';

/**
 * Records request count and latency for HTTP endpoints.
 */
@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();
    const response = httpContext.getResponse<Response>();

    if (request.path === METRICS_PATH) {
      return next.handle();
    }

    const startTime = process.hrtime.bigint();

    return next.handle().pipe(
      tap({
        finalize: () => {
          const durationSeconds =
            Number(process.hrtime.bigint() - startTime) /
            NANOSECONDS_PER_SECOND;
          const route = this.resolveRouteLabel(request);

          this.metricsService.observeHttpRequest({
            method: request.method,
            route,
            statusCode: response.statusCode,
            durationSeconds,
          });
        },
      }),
    );
  }

  private resolveRouteLabel(request: Request): string {
    const routeObj = request.route as { path?: string } | undefined;
    if (routeObj?.path) {
      return `${request.baseUrl}${routeObj.path}`;
    }

    return request.path || 'unknown';
  }
}
