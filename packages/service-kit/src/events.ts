import { DynamicModule, Global, Inject, Injectable, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ClientProxy, ClientsModule, Transport } from '@nestjs/microservices';
import { CLIENTS, type EventName } from '@skillbridge/contracts';
import { timeout } from 'rxjs';
import { env, envInt } from './env.js';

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
    this.broker.emit(event, { ...payload, occurredAt: new Date().toISOString() }).pipe(timeout(3000)).subscribe({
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
      imports: [ClientsModule.register([{ name: CLIENTS.EVENT_BUS, transport: Transport.REDIS, options: redisTransportOptions() }])],
      providers: [EventBus],
      exports: [EventBus],
    };
  }
}
