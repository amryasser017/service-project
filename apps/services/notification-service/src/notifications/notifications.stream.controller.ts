import { Controller, Headers, Query, Sse, UseGuards, type MessageEvent } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor, InternalOnlyGuard } from '@skillbridge/service-kit';
import type { Observable } from 'rxjs';
import { NotificationsService } from './notifications.service.js';

/**
 * Live notifications over Server-Sent Events (text/event-stream).
 * Reached only through the API Gateway (internal token + forwarded identity).
 */
@Controller('notifications')
@UseGuards(InternalOnlyGuard)
export class NotificationStreamController {
  constructor(private readonly n: NotificationsService) {}

  @Sse('stream')
  stream(@CurrentActor() actor: Actor, @Query('since') since?: string, @Headers('last-event-id') lastEventId?: string): Observable<MessageEvent> {
    return this.n.stream(actor, lastEventId || since);
  }
}
