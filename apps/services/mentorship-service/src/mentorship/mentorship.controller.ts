import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MENTORSHIP, type Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor } from '@skillbridge/service-kit';
import { MentorshipService } from './mentorship.service.js';
import { RequestMentorshipDto } from './dto/request-mentorship.dto.js';
import { ScheduleSessionDto } from './dto/schedule-session.dto.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
@UseInterceptors(LoggingInterceptor)
export class MentorshipController {
  constructor(private readonly m: MentorshipService) {}

  @MessagePattern(MENTORSHIP.health) health() { return { service: 'mentorship-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(MENTORSHIP.request) @UseGuards(ActorGuard) request(@Payload(new ZodValidationPipe(RequestMentorshipDto)) dto: RequestMentorshipDto) { return this.m.request(requireActor(dto.actor), dto); }
  @MessagePattern(MENTORSHIP.list) @UseGuards(ActorGuard) list(@Payload() p: P) { return this.m.list(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.get) @UseGuards(ActorGuard) get(@Payload() p: P) { return this.m.get(requireActor(p.actor), String(p.id)); }
  @MessagePattern(MENTORSHIP.respond) @UseGuards(ActorGuard) respond(@Payload() p: P) { return this.m.respond(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.end) @UseGuards(ActorGuard) end(@Payload() p: P) { return this.m.end(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.schedule) @UseGuards(ActorGuard) schedule(@Payload(new ZodValidationPipe(ScheduleSessionDto)) dto: ScheduleSessionDto) { return this.m.schedule(requireActor(dto.actor), dto); }
  @MessagePattern(MENTORSHIP.updateSession) @UseGuards(ActorGuard) updateSession(@Payload() p: P) { return this.m.updateSession(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.feedback) @UseGuards(ActorGuard) feedback(@Payload() p: P) { return this.m.feedback(requireActor(p.actor), p); }
  @MessagePattern(MENTORSHIP.mentorReviews) reviews(@Payload() p: P) { return this.m.mentorReviews(String(p.mentorId)); }
  @MessagePattern(MENTORSHIP.stats) stats() { return this.m.stats(); }
}
