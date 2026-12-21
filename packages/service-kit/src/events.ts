import { DynamicModule, Global, Inject, Injectable, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ClientProxy, ClientsModule, Transport } from '@nestjs/microservices';
import { CLIENTS, type EventName } from '@skillbridge/contracts';
import { lastValueFrom, timeout } from 'rxjs';
import { env, envInt } from './env.js';
import { HttpEventFanoutClient, isHttpTransport } from './http-transport.js';

// On serverless platforms a function may be frozen as soon as the response is sent.
// waitUntil (Vercel) keeps it alive until the event deliveries (webhooks) have finished.
let waitUntil: ((p: Promise<unknown>) => void) | undefined;
import('@vercel/functions').then(m => { waitUntil = m.waitUntil; }).catch(() => undefined);

/**
 * Publishes domain events on the Redis broker with emit() (fire and forget).
 * If Redis is down the business action still succeeds; we only log a warning,
 * exactly like the order_created demo in the Week 7 lab.
 */
@Injectable()
export class EventBus implements OnModuleInit {
  private readonly logger = new Logger('EventBus');
  constructor(@Inject(CLIENTS.EVENT_BUS) private readonly broker: ClientProxy) {}

  async onModuleInit() {
    this.broker.connect().catch(() => this.logger.warn('Redis broker not reachable yet: events will be retried on publish'));
  }

  publish<T extends object>(event: EventName, payload: T): void {
    const message = { ...payload, occurredAt: new Date().toISOString() };
    if (isHttpTransport()) {
      // HTTP mode: the event is delivered as a webhook to every subscriber service.
      const delivery = lastValueFrom(this.broker.emit(event, message), { defaultValue: undefined })
        .catch(() => this.logger.warn(`Event "${event}" could not be delivered`));
      waitUntil?.(delivery);
      return;
    }
    this.broker.emit(event, message).pipe(timeout(3000)).subscribe({
      error: () => this.logger.warn(`Broker unavailable: "${event}" was not published`),
    });
  }
}

export function redisTransportOptions() {
  return {
    host: env('REDIS_HOST', '127.0.0.1'),
    port: envInt('REDIS_PORT', 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    retryAttempts: 5,
    retryDelay: 2000,
  };
}

@Global()
@Module({})
export class EventBusModule {
  static forRoot(): DynamicModule {
    return {
      module: EventBusModule,
      imports: [ClientsModule.register([isHttpTransport()
        ? { name: CLIENTS.EVENT_BUS, customClass: HttpEventFanoutClient }
        : { name: CLIENTS.EVENT_BUS, transport: Transport.REDIS, options: redisTransportOptions() }])],
      providers: [EventBus],
      exports: [EventBus],
    };
  }
}
