import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { EVENTS, PROFILE, type Actor, type UserRegisteredEvent } from '@skillbridge/contracts';
import { requireActor, requireAdmin } from '@skillbridge/service-kit';
import { ProfileService } from './profile.service.js';

type P<T = Record<string, unknown>> = T & { actor?: Actor };

@Controller()
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @MessagePattern(PROFILE.health) health() { return { service: 'profile-service', transport: 'tcp+redis', status: 'ok' }; }
  @MessagePattern(PROFILE.me) me(@Payload() p: P) { return this.profiles.me(requireActor(p.actor)); }
  @MessagePattern(PROFILE.get) get(@Payload() p: P<{ userId: string }>) { return this.profiles.get(p.userId); }
  @MessagePattern(PROFILE.batch) batch(@Payload() p: P<{ ids: string[] }>) { return this.profiles.batch(p.ids); }
  @MessagePattern(PROFILE.update) update(@Payload() p: P) { return this.profiles.update(requireActor(p.actor), p); }
  @MessagePattern(PROFILE.addSkill) addSkill(@Payload() p: P) { return this.profiles.addSkill(requireActor(p.actor), p); }
  @MessagePattern(PROFILE.updateSkill) updateSkill(@Payload() p: P) { return this.profiles.updateSkill(requireActor(p.actor), p); }
  @MessagePattern(PROFILE.removeSkill) removeSkill(@Payload() p: P) { return this.profiles.removeSkill(requireActor(p.actor), p); }
  @MessagePattern(PROFILE.searchSkills) searchSkills(@Payload() p: P) { return this.profiles.searchSkills(p, p.actor); }
  @MessagePattern(PROFILE.directory) directory(@Payload() p: P) { return this.profiles.directory(p, p.actor); }
  @MessagePattern(PROFILE.matches) matches(@Payload() p: P) { return this.profiles.matches(requireActor(p.actor)); }
  @MessagePattern(PROFILE.mentors) mentors(@Payload() p: P) { return this.profiles.mentors(p, p.actor); }
  @MessagePattern(PROFILE.updateMentor) updateMentor(@Payload() p: P) { return this.profiles.updateMentor(requireActor(p.actor), p); }
  @MessagePattern(PROFILE.categories) categories() { return this.profiles.categories(); }
  @MessagePattern(PROFILE.createCategory) createCategory(@Payload() p: P) { requireAdmin(p.actor); return this.profiles.createCategory(p); }
  @MessagePattern(PROFILE.deleteCategory) deleteCategory(@Payload() p: P<{ id: string }>) { requireAdmin(p.actor); return this.profiles.deleteCategory(p.id); }
  @MessagePattern(PROFILE.stats) stats() { return this.profiles.stats(); }

  // ---- Broker events: keep a local read model up to date, no synchronous coupling ----
  @EventPattern(EVENTS.userRegistered)
  onRegistered(@Payload() e: UserRegisteredEvent) { return this.profiles.ensure(e.userId, e.name); }

  @EventPattern(EVENTS.userUpdated)
  onUpdated(@Payload() e: { userId: string; name: string }) { return this.profiles.rename(e.userId, e.name); }

  @EventPattern(EVENTS.exchangeCompleted)
  onExchangeCompleted(@Payload() e: { teacherIds: string[]; learnerIds: string[] }) { return this.profiles.countSessions(e); }

  @EventPattern(EVENTS.exchangeResolved)
  onExchangeResolved(@Payload() e: { outcome: string; teacherIds: string[]; learnerIds: string[] }) {
    return e.outcome === 'pay_teacher' ? this.profiles.countSessions(e) : undefined;
  }

  @EventPattern(EVENTS.mentorshipFeedback)
  onMentorFeedback(@Payload() e: { mentorId: string; rating: number }) { return this.profiles.rateMentor(e.mentorId, e.rating); }
}
