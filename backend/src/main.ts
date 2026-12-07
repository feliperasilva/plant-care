import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { loadAppConfig } from './config/app.config';
import { setupSwagger } from './config/swagger.config';

async function bootstrap() {
  const config = loadAppConfig();
  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
  });
  app.useGlobalFilters(new AllExceptionsFilter());
  setupSwagger(app);

  await app.listen(config.port);
}
void bootstrap();
