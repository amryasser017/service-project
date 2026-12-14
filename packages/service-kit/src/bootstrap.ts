import 'reflect-metadata';
import { INestApplication, Logger, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { env, envInt, loadEnv } from './env.js';
import { ServiceErrorFilter } from './errors.js';
import { redisTransportOptions } from './events.js';

export interface BootstrapOptions {
  name: string;
  module: Type<unknown>;
  /** HTTP port (REST services). Omit for pure TCP services. */
  httpPort?: number;
  /** TCP port for @MessagePattern handlers. */
  tcpPort?: number;
  /** Subscribe to the Redis broker for @EventPattern handlers. */
  subscribeEvents?: boolean;
  /** Extra transports (e.g. gRPC). */
  extra?: (app: INestApplication) => Promise<void> | void;
  bodyLimit?: string;
}

/**
 * Starts a SkillBridge service as a NestJS hybrid application:
 * optional HTTP listener, optional TCP microservice, optional Redis event subscriber.
 * Binds to 0.0.0.0 and reads PORT/TCP_PORT from the environment (deployment lesson).
 */
export async function bootstrapService(opts: BootstrapOptions): Promise<INestApplication> {
  loadEnv();
  const logger = new Logger(opts.name);
  const app = await NestFactory.create(opts.module, { logger: ['error', 'warn', 'log'] });
  app.enableShutdownHooks();
  // Registered before the transports are connected so they inherit it (inheritAppConfig).
  app.useGlobalFilters(new ServiceErrorFilter());
  const host = env('HOST', '0.0.0.0');

  if (opts.tcpPort !== undefined) {
    const port = envInt('TCP_PORT', opts.tcpPort);
    app.connectMicroservice<MicroserviceOptions>(
      { transport: Transport.TCP, options: { host, port } },
      { inheritAppConfig: true },
    );
    logger.log(`TCP transport on ${host}:${port}`);
  }
  if (opts.subscribeEvents) {
    app.connectMicroservice<MicroserviceOptions>({ transport: Transport.REDIS, options: redisTransportOptions() }, { inheritAppConfig: true });
  }
  await opts.extra?.(app);
  // Connect to the database (onModuleInit) before any transport accepts messages.
  await app.init();
  await app.startAllMicroservices().catch(err => logger.warn(`A transport failed to start: ${(err as Error).message}`));
  if (opts.httpPort !== undefined) {
    const port = envInt('PORT', opts.httpPort);
    await app.listen(port, host);
    logger.log(`HTTP listening on http://${host}:${port}`);
  }
  logger.log(`${opts.name} is ready`);
  return app;
}
