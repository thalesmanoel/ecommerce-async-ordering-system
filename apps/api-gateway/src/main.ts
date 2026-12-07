import 'reflect-metadata';
import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: new ConsoleLogger({ json: true }) });
  configureApp(app);
  app.enableShutdownHooks();
  const port = app.get(ConfigService).getOrThrow<number>('GATEWAY_HTTP_PORT');
  await app.listen(port);
}

void bootstrap().catch(() => {
  new ConsoleLogger('Bootstrap', { json: true }).error('Falha ao iniciar o API Gateway');
  process.exitCode = 1;
});
