import 'reflect-metadata';
import { AddressInfo } from 'node:net';
import { Controller, INestApplication, Module, Post, Body } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { IsString } from 'class-validator';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

class ValidationDto {
  @IsString()
  name!: string;
}

@Controller('validation-test')
class ValidationController {
  @Post()
  create(@Body() body: ValidationDto): ValidationDto {
    return body;
  }
}

@Module({ imports: [AppModule], controllers: [ValidationController] })
class TestModule {}

describe('API Gateway HTTP', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    app = await NestFactory.create(TestModule, { logger: false });
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('responde health sem depender de banco ou RabbitMQ', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', service: 'api-gateway' });
    expect(response.headers.get('x-correlation-id')).toMatch(/^[a-f0-9-]{36}$/);
  });

  it('preserva o identificador de correlação recebido', async () => {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { 'x-correlation-id': 'request-123' },
    });
    expect(response.headers.get('x-correlation-id')).toBe('request-123');
  });

  it('substitui um identificador de correlação inválido', async () => {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { 'x-correlation-id': 'invalid value' },
    });
    expect(response.headers.get('x-correlation-id')).toMatch(/^[a-f0-9-]{36}$/);
  });

  it('expõe a interface Swagger', async () => {
    const response = await fetch(`${baseUrl}/api/docs`);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('swagger-ui');
  });

  it('documenta o endpoint de saúde no OpenAPI', async () => {
    const response = await fetch(`${baseUrl}/api/docs-json`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ paths: { '/health': { get: {} } } });
  });

  it.each([{ name: 123 }, { name: 'valid', unexpected: true }])(
    'rejeita dados inválidos ou campos extras: %j',
    async (body) => {
      const response = await fetch(`${baseUrl}/validation-test`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      expect(response.status).toBe(400);
    },
  );

  it('aceita um DTO válido', async () => {
    const response = await fetch(`${baseUrl}/validation-test`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'valid' }),
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ name: 'valid' });
  });

  it('retorna 404 para rotas ainda não implementadas', async () => {
    const response = await fetch(`${baseUrl}/orders`);
    expect(response.status).toBe(404);
  });
});
