import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MENTORSHIP, type Actor } from '@skillbridge/contracts';
import { requireActor } from '@skillbridge/service-kit';
import { MentorshipService } from './mentorship.service.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
export class MentorshipController {
  constructor(private readonly m: MentorshipService) {}

  @MessagePattern(MENTORSHIP.health) health() { return { service: 'mentorship-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(MENTORSHIP.request) request(@Payload() p: P) { return this.m.request(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.list) list(@Payload() p: P) { return this.m.list(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.get) get(@Payload() p: P) { return this.m.get(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MENTORSHIP.respond) respond(@Payload() p: P) { return this.m.respond(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.end) end(@Payload() p: P) { return this.m.end(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.schedule) schedule(@Payload() p: P) { return this.m.schedule(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.updateSession) updateSession(@Payload() p: P) { return this.m.updateSession(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.feedback) feedback(@Payload() p: P) { return this.m.feedback(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.mentorReviews) reviews(@Payload() p: P) { return this.m.mentorReviews(String(p.mentorId)); }
  @MessagePattern(MENTORSHIP.stats) stats() { return this.m.stats(); }
}
