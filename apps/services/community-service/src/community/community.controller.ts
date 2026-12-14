import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { COMMUNITY, type Actor } from '@skillbridge/contracts';
import { requireActor } from '@skillbridge/service-kit';
import { CommunityService } from './community.service.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
export class CommunityController {
  constructor(private readonly c: CommunityService) {}

  @MessagePattern(COMMUNITY.health) health() { return { service: 'community-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(COMMUNITY.list) list(@Payload() p: P) { return this.c.list(p, p.actor); }
  @MessagePattern(COMMUNITY.get) get(@Payload() p: P) { return this.c.get(String(p.idOrSlug), p.actor); }
  @MessagePattern(COMMUNITY.mine) mine(@Payload() p: P) { return this.c.mine(requireActor(p.actor)); }
  @MessagePattern(COMMUNITY.create) create(@Payload() p: P) { return this.c.create(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.update) update(@Payload() p: P) { return this.c.update(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.remove) remove(@Payload() p: P) { return this.c.remove(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.join) join(@Payload() p: P) { return this.c.join(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.leave) leave(@Payload() p: P) { return this.c.leave(requireActor(p.actor), String(p.id)); }
  @MessagePattern(COMMUNITY.posts) posts(@Payload() p: P) { return this.c.posts(String(p.id), p, p.actor); }
  @MessagePattern(COMMUNITY.createPost) createPost(@Payload() p: P) { return this.c.createPost(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.reply) reply(@Payload() p: P) { return this.c.reply(requireActor(p.actor), p); }
  @MessagePattern(COMMUNITY.rsvp) rsvp(@Payload() p: P) { return this.c.rsvp(requireActor(p.actor), String(p.postId)); }
  @MessagePattern(COMMUNITY.removePost) removePost(@Payload() p: P) { return this.c.removePost(requireActor(p.actor), String(p.postId)); }
  @MessagePattern(COMMUNITY.stats) stats() { return this.c.stats(); }
}
