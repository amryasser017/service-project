import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { COMMUNITY, type Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor } from '@skillbridge/service-kit';
import { CommunityService } from './community.service.js';
import { CreateCommunityDto } from './dto/create-community.dto.js';
import { CreatePostDto } from './dto/create-post.dto.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
@UseInterceptors(LoggingInterceptor)
export class CommunityController {
  constructor(private readonly c: CommunityService) {}

  @MessagePattern(COMMUNITY.health) health() { return { service: 'community-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(COMMUNITY.list) list(@Payload() p: P) { return this.c.list(p, p.actor); }
  @MessagePattern(COMMUNITY.get) get(@Payload() p: P) { return this.c.get(String(p.idOrSlug), p.actor); }
  @MessagePattern(COMMUNITY.mine) @UseGuards(ActorGuard) mine(@Payload() p: P) { return this.c.mine(requireActor(p.actor)); }
  @MessagePattern(COMMUNITY.create) @UseGuards(ActorGuard) create(@Payload(new ZodValidationPipe(CreateCommunityDto)) dto: CreateCommunityDto) { return this.c.create(requireActor(dto.actor), dto); }
  @MessagePattern(COMMUNITY.update) @UseGuards(ActorGuard) update(@Payload() p: P) { return this.c.update(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.remove) @UseGuards(ActorGuard) remove(@Payload() p: P) { return this.c.remove(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.join) @UseGuards(ActorGuard) join(@Payload() p: P) { return this.c.join(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.leave) @UseGuards(ActorGuard) leave(@Payload() p: P) { return this.c.leave(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.posts) posts(@Payload() p: P) { return this.c.posts(String(p.id), p, p.actor); }
  @MessagePattern(COMMUNITY.createPost) @UseGuards(ActorGuard) createPost(@Payload(new ZodValidationPipe(CreatePostDto)) dto: CreatePostDto) { return this.c.createPost(requireActor(dto.actor), dto); }
  @MessagePattern(COMMUNITY.reply) @UseGuards(ActorGuard) reply(@Payload() p: P) { return this.c.reply(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.rsvp) @UseGuards(ActorGuard) rsvp(@Payload() p: P) { return this.c.rsvp(requireActor(p.actor), String(p.postId)); }
  @MessagePattern(COMMUNITY.removePost) @UseGuards(ActorGuard) removePost(@Payload() p: P) { return this.c.removePost(requireActor(p.actor), String(p.postId)); }
  @MessagePattern(COMMUNITY.stats) stats() { return this.c.stats(); }
}
