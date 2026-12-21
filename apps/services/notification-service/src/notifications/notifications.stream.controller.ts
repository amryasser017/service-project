import { Controller, Headers, Query, Sse, UseGuards, type MessageEvent, UseInterceptors } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, CurrentActor, InternalOnlyGuard } from '@skillbridge/service-kit';
import type { Observable } from 'rxjs';
import { NotificationsService } from './notifications.service.js';
import { StreamQueryDto } from './dto/stream-query.dto.js';

/**
 * Live notifications over Server-Sent Events (text/event-stream).
 * Reached only through the API Gateway (internal token + forwarded identity).
 */
@Controller('notifications')
@UseGuards(InternalOnlyGuard, ActorGuard)
@UseInterceptors(LoggingInterceptor)
export class NotificationStreamController {
  constructor(private readonly n: NotificationsService) {}

  @Sse('stream')
  stream(@CurrentActor() actor: Actor, @Query(new ZodValidationPipe(StreamQueryDto)) q: StreamQueryDto, @Headers('last-event-id') lastEventId?: string): Observable<MessageEvent> {
    return this.n.stream(actor, lastEventId && !Number.isNaN(Date.parse(lastEventId)) ? lastEventId : q.since);
  }
}
