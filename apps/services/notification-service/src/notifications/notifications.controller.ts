import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { EVENTS, NOTIFICATION, type Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor } from '@skillbridge/service-kit';
import { NotificationsService, type Draft } from './notifications.service.js';
import { ListNotificationsDto } from './dto/list-notifications.dto.js';

type P = Record<string, unknown> & { actor?: Actor };
type E = Record<string, any>;

/**
 * Event-driven: no other service calls notification-service to "send a notification".
 * They only announce what happened; this service decides who should hear about it.
 */
@Controller()
@UseInterceptors(LoggingInterceptor)
export class NotificationsController {
  constructor(private readonly n: NotificationsService) {}

  @MessagePattern(NOTIFICATION.health) health() { return { service: 'notification-service', transport: 'tcp+redis', status: 'ok' }; }
  @MessagePattern(NOTIFICATION.list) @UseGuards(ActorGuard) list(@Payload(new ZodValidationPipe(ListNotificationsDto)) dto: ListNotificationsDto) { return this.n.list(requireActor(dto.actor), dto); }
  @MessagePattern(NOTIFICATION.read) @UseGuards(ActorGuard) read(@Payload() p: P) { return this.n.read(requireActor(p.actor), String(p.id)); }
  @MessagePattern(NOTIFICATION.readAll) @UseGuards(ActorGuard) readAll(@Payload() p: P) { return this.n.readAll(requireActor(p.actor)); }
  @MessagePattern(NOTIFICATION.unread) @UseGuards(ActorGuard) unread(@Payload() p: P) { return this.n.unread(requireActor(p.actor)); }

  private one(userId: string | undefined, d: Draft) { return userId ? this.n.create(userId, d) : undefined; }
  private many(ids: string[] | undefined, d: Draft) { return Promise.all((ids ?? []).map(id => this.n.create(id, d))); }

  @EventPattern(EVENTS.userRegistered)
  welcome(@Payload() e: E) {
    return this.one(e.userId, { type: 'welcome', title: `Welcome to SkillBridge, ${String(e.name).split(' ')[0]}`, body: 'You received 3 starter credits. Add the skills you can teach and want to learn to get your first matches.', link: '/onboarding', dedupeKey: `welcome:${e.userId}` });
  }
  @EventPattern(EVENTS.walletCredited)
  credited(@Payload() e: E) {
    if (e.type === 'welcome') return;
    return this.one(e.userId, { type: 'credits', title: `+${e.amount} Skill Credit${e.amount > 1 ? 's' : ''}`, body: e.description, link: '/wallet' });
  }
  @EventPattern(EVENTS.exchangeRequested)
  exRequested(@Payload() e: E) {
    return this.one(e.toUserId, { type: 'exchange', title: `${e.fromName ?? 'A member'} wants to learn ${e.skill}`, body: e.type === 'direct' ? 'They propose a direct skill swap.' : 'Credits are already reserved for this session.', link: `/exchanges/${e.exchangeId}`, actorName: e.fromName });
  }
  @EventPattern(EVENTS.exchangeAccepted)
  exAccepted(@Payload() e: E) { return this.one(e.toUserId, { type: 'exchange', title: `${e.byName} accepted your request`, body: `Your ${e.skill} session is confirmed. Coordinate the details in the session chat.`, link: `/exchanges/${e.exchangeId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.exchangeDeclined)
  exDeclined(@Payload() e: E) { return this.one(e.toUserId, { type: 'exchange', title: `${e.byName} declined your request`, body: `Reserved credits for ${e.skill} were returned to your wallet.`, link: `/exchanges/${e.exchangeId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.exchangeCancelled)
  exCancelled(@Payload() e: E) { return this.one(e.toUserId, { type: 'exchange', title: `${e.byName} cancelled the ${e.skill} session`, body: 'Any reserved credits were returned to the learner.', link: `/exchanges/${e.exchangeId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.exchangeCompleted)
  exCompleted(@Payload() e: E) { return this.many(e.participants, { type: 'exchange', title: `${e.skill} session completed`, body: e.credits ? `${e.credits} credit${e.credits > 1 ? 's were' : ' was'} transferred. Leave a review to help the community.` : 'Thank you for exchanging knowledge. Leave a review for your partner.', link: `/exchanges/${e.exchangeId}` }); }
  @EventPattern(EVENTS.exchangeDisputed)
  exDisputed(@Payload() e: E) { return this.one(e.toUserId, { type: 'exchange', title: `A dispute was opened on ${e.skill}`, body: 'Credits stay reserved until the SkillBridge team reviews the session.', link: `/exchanges/${e.exchangeId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.exchangeResolved)
  exResolved(@Payload() e: E) { return this.many(e.participants, { type: 'exchange', title: `Dispute on ${e.skill} resolved`, body: e.outcome === 'pay_teacher' ? 'The reserved credits were paid to the teacher.' : 'The reserved credits were returned to the learner.', link: `/exchanges/${e.exchangeId}` }); }
  @EventPattern(EVENTS.mentorshipRequested)
  mRequested(@Payload() e: E) { return this.one(e.toUserId, { type: 'mentorship', title: `${e.byName} asked you for ${e.direction === 'reverse' ? 'reverse ' : ''}mentorship`, body: `Topic: ${e.topic}`, link: `/mentorship/${e.mentorshipId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.mentorshipResponded)
  mResponded(@Payload() e: E) { return this.one(e.toUserId, { type: 'mentorship', title: e.accepted ? `${e.byName} is now your mentor` : `${e.byName} declined your mentorship request`, body: e.accepted ? `Schedule your first session on "${e.topic}".` : 'You can explore other mentors with similar expertise.', link: `/mentorship/${e.mentorshipId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.mentorshipSessionScheduled)
  mScheduled(@Payload() e: E) { return this.one(e.toUserId, { type: 'mentorship', title: `New mentorship session with ${e.byName}`, body: `${e.topic} · ${new Date(e.scheduledAt).toUTCString().slice(0, 22)} UTC`, link: `/mentorship/${e.mentorshipId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.mentorshipFeedback)
  mFeedback(@Payload() e: E) { return this.one(e.toUserId, { type: 'mentorship', title: `${e.byName} rated your session ${e.rating}/5`, body: 'Thank you for sharing your experience.', link: '/mentorship' }); }
  @EventPattern(EVENTS.problemResponded)
  pResponded(@Payload() e: E) {
    return this.many(e.toUserIds, { type: 'problem', title: `${e.byName} ${e.kind === 'solution' ? 'suggested a solution' : e.kind === 'experience' ? 'shared a related experience' : 'replied'}`, body: e.title, link: `/problems/${e.problemId}`, actorName: e.byName });
  }
  @EventPattern(EVENTS.problemSolved)
  pSolved(@Payload() e: E) { return this.one(e.helperId, { type: 'problem', title: 'Your answer was accepted as the solution', body: `"${e.title}" — you earned 1 contribution credit.`, link: `/problems/${e.problemId}`, actorName: e.byName, dedupeKey: `solved:${e.problemId}` }); }
  @EventPattern(EVENTS.experienceLiked)
  eLiked(@Payload() e: E) { return this.one(e.toUserId, { type: 'experience', title: `${e.byName} found your experience valuable`, body: e.title, link: `/experiences/${e.experienceId}`, actorName: e.byName }); }
  @EventPattern(EVENTS.communityJoined)
  cJoined(@Payload() e: E) { return this.one(e.toUserId, { type: 'community', title: `${e.byName} joined ${e.groupName}`, body: 'Say hello and help them get started.', link: `/communities/${e.slug}`, actorName: e.byName }); }
  @EventPattern(EVENTS.communityPosted)
  cPosted(@Payload() e: E) {
    if (e.kind !== 'session') return;
    return this.many(e.toUserIds, { type: 'community', title: `New group session in ${e.groupName}`, body: e.title, link: `/communities/${e.slug}`, actorName: e.byName });
  }
}
