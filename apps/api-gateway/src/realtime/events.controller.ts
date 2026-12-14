import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, type NotificationCreatedEvent } from '@skillbridge/contracts';
import { RealtimeGateway } from './realtime.gateway.js';

/** Broker → browser bridge. The gateway is a Redis subscriber like any other service. */
@Controller()
export class EventsBridge {
  private readonly logger = new Logger('EventsBridge');
  constructor(private readonly realtime: RealtimeGateway) {}

  @EventPattern(EVENTS.notificationCreated)
  notification(@Payload() e: NotificationCreatedEvent) { this.realtime.emitToUser(e.userId, 'notification', e.notification); }

  @EventPattern(EVENTS.walletCredited)
  wallet(@Payload() e: { userId: string; balance: number; amount: number }) { this.realtime.emitToUser(e.userId, 'wallet:update', { balance: e.balance, amount: e.amount }); }

  @EventPattern(EVENTS.exchangeAccepted)
  exchange(@Payload() e: { toUserId: string; exchangeId: string }) { this.realtime.emitToUser(e.toUserId, 'exchange:update', { id: e.exchangeId }); }
}
