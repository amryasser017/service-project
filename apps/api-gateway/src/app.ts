import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { HttpErrorFilter, loadEnv } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';
import { corsOrigins } from './core/cors.js';

/**
 * Builds the API Gateway application. Used by main.ts (a long-running server, locally or in
 * Docker) and by api/index.js (a Vercel serverless function), so both run the same code.
 */
export async function createGatewayApp(): Promise<NestExpressApplication> {
  loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useBodyParser('json', { limit: '1mb' });
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  // Only the gateway enables CORS: it is the only backend the browser talks to.
  app.enableCors({ origin: corsOrigins(), credentials: true });
  app.useGlobalFilters(new HttpErrorFilter());
  app.enableShutdownHooks();
  await app.init();
  return app;
}
