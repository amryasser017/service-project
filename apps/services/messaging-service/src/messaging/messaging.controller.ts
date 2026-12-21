import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MESSAGING, type Actor } from '@skillbridge/contracts';
import { requireActor } from '@skillbridge/service-kit';
import { MessagingService } from './messaging.service.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
export class MessagingController {
  constructor(private readonly m: MessagingService) {}

  @MessagePattern(MESSAGING.health) health() { return { service: 'messaging-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(MESSAGING.conversations) conversations(@Payload() p: P) { return this.m.conversations(requireActor(p.actor)); }
  @MessagePattern(MESSAGING.open) open(@Payload() p: P) { return this.m.open(requireActor(p.actor), p); }
  @MessagePattern(MESSAGING.get) get(@Payload() p: P) { return this.m.get(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MESSAGING.messages) messages(@Payload() p: P) { return this.m.messages(requireActor(p.actor), p); }
  @MessagePattern(MESSAGING.send) send(@Payload() p: P) { return this.m.send(requireActor(p.actor), p); }
  @MessagePattern(MESSAGING.read) read(@Payload() p: P) { return this.m.markRead(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MESSAGING.poll) poll(@Payload() p: P) { return this.m.poll(requireActor(p.actor), p); }
  @MessagePattern(MESSAGING.unread) unread(@Payload() p: P) { return this.m.unread(requireActor(p.actor)); }
}
