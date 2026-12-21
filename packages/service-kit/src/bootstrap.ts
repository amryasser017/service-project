import 'reflect-metadata';
import { INestApplication, Logger, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { env, envInt, loadEnv } from './env.js';
import { ServiceErrorFilter } from './errors.js';
import { redisTransportOptions } from './events.js';
import { HttpRpcServer, isHttpTransport, mountHttpTransport } from './http-transport.js';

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
  const app = await createServiceApp(opts);
  const logger = new Logger(opts.name);
  const host = env('HOST', '0.0.0.0');
  // In HTTP mode every service needs an HTTP port, even the ones that are TCP-only locally.
  const httpPort = opts.httpPort ?? (isHttpTransport() ? opts.tcpPort : undefined);
  if (httpPort !== undefined) {
    const port = envInt('PORT', httpPort);
    await app.listen(port, host);
    logger.log(`HTTP listening on http://${host}:${port}`);
  }
  logger.log(`${opts.name} is ready${isHttpTransport() ? ' (HTTP transport)' : ''}`);
  return app;
}

/**
 * Builds and initialises the Nest application without listening on a port.
 * Local mode: hybrid app (HTTP + TCP + Redis + extras such as gRPC).
 * HTTP mode (TRANSPORT=http or Vercel): message and event patterns are served by HttpRpcServer
 * on /_rpc and /_events of the same HTTP app.
 */
export async function createServiceApp(opts: BootstrapOptions): Promise<INestApplication> {
  loadEnv();
  const logger = new Logger(opts.name);
  const app = await NestFactory.create(opts.module, { logger: ['error', 'warn', 'log'] });
  app.enableShutdownHooks();
  // Registered before the transports are connected so they inherit it (inheritAppConfig).
  app.useGlobalFilters(new ServiceErrorFilter());
  const host = env('HOST', '0.0.0.0');

  if (isHttpTransport()) {
    const server = new HttpRpcServer();
    app.connectMicroservice({ strategy: server }, { inheritAppConfig: true });
    mountHttpTransport(app, server);
    logger.log('HTTP transport: patterns on /_rpc, events on /_events');
  } else {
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
  }
  // Connect to the database (onModuleInit) before any transport accepts messages.
  await app.init();
  await app.startAllMicroservices().catch(err => logger.warn(`A transport failed to start: ${(err as Error).message}`));
  return app;
}

type RequestHandler = (req: unknown, res: unknown) => unknown;

/**
 * Serverless entry (Vercel): the app is created once per instance and reused by every request.
 * Usage in api/index.js:  export default createServerlessHandler(options);
 */
export function createServerlessHandler(opts: BootstrapOptions | (() => Promise<INestApplication>)): RequestHandler {
  let ready: Promise<RequestHandler> | undefined;
  return async (req, res) => {
    ready ??= (typeof opts === 'function' ? opts() : createServiceApp(opts))
      .then(app => app.getHttpAdapter().getInstance() as RequestHandler)
      .catch(err => { ready = undefined; throw err; });
    const handler = await ready;
    return handler(req, res);
  };
}
