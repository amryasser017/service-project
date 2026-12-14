import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { HttpErrorFilter, envInt, loadEnv, redisTransportOptions } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';
import { corsOrigins } from './core/cors.js';

loadEnv();
const logger = new Logger('api-gateway');
const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn', 'log'] });
app.useBodyParser('json', { limit: '1mb' });
app.set('trust proxy', 1);
app.disable('x-powered-by');
// Only the gateway enables CORS: it is the only process the browser talks to.
app.enableCors({ origin: corsOrigins(), credentials: true });
app.useGlobalFilters(new HttpErrorFilter());
app.enableShutdownHooks();

// The gateway also SUBSCRIBES to the broker so it can push live updates (notifications,
// wallet changes) to open browser tabs over Socket.IO.
app.connectMicroservice<MicroserviceOptions>({ transport: Transport.REDIS, options: redisTransportOptions() });
await app.startAllMicroservices().catch(e => logger.warn(`Redis subscription not available: ${(e as Error).message}`));

const port = envInt('PORT', 4000);
await app.listen(port, '0.0.0.0');
logger.log(`API Gateway listening on http://0.0.0.0:${port}`);
