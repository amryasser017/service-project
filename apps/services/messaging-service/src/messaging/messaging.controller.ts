import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MESSAGING, type Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor } from '@skillbridge/service-kit';
import { MessagingService } from './messaging.service.js';
import { OpenConversationDto } from './dto/open-conversation.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { PollMessagesDto } from './dto/poll-messages.dto.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
@UseInterceptors(LoggingInterceptor)
export class MessagingController {
  constructor(private readonly m: MessagingService) {}

  @MessagePattern(MESSAGING.health) health() { return { service: 'messaging-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(MESSAGING.conversations) @UseGuards(ActorGuard) conversations(@Payload() p: P) { return this.m.conversations(requireActor(p.actor)); }
  @MessagePattern(MESSAGING.open) @UseGuards(ActorGuard) open(@Payload(new ZodValidationPipe(OpenConversationDto)) dto: OpenConversationDto) { return this.m.open(requireActor(dto.actor), dto); }
  @MessagePattern(MESSAGING.get) @UseGuards(ActorGuard) get(@Payload() p: P) { return this.m.get(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MESSAGING.messages) @UseGuards(ActorGuard) messages(@Payload() p: P) { return this.m.messages(requireActor(p.actor), p); }
  @MessagePattern(MESSAGING.send) @UseGuards(ActorGuard) send(@Payload(new ZodValidationPipe(SendMessageDto)) dto: SendMessageDto) { return this.m.send(requireActor(dto.actor), dto); }
  @MessagePattern(MESSAGING.read) @UseGuards(ActorGuard) read(@Payload() p: P) { return this.m.markRead(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MESSAGING.poll) @UseGuards(ActorGuard) poll(@Payload(new ZodValidationPipe(PollMessagesDto)) dto: PollMessagesDto) { return this.m.poll(requireActor(dto.actor), dto); }
  @MessagePattern(MESSAGING.unread) @UseGuards(ActorGuard) unread(@Payload() p: P) { return this.m.unread(requireActor(p.actor)); }
}
