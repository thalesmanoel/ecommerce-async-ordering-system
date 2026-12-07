import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NextFunction, Request, Response } from 'express';

export function configureApp(app: INestApplication): void {
  app.use((request: Request, response: Response, next: NextFunction) => {
    const incomingId = request.header('x-correlation-id');
    const correlationId =
      incomingId && /^[a-zA-Z0-9_-]{1,128}$/.test(incomingId) ? incomingId : randomUUID();

    request.headers['x-correlation-id'] = correlationId;
    response.setHeader('x-correlation-id', correlationId);
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('E-commerce API Gateway')
    .setDescription('Ponto de entrada HTTP do sistema de e-commerce.')
    .setVersion('1.0')
    .build();

  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));
}
