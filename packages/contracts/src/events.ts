/**
 * Domain events published on the message broker (Redis) with emit().
 * Publishers never wait for subscribers: each subscriber reacts on its own.
 */
export const EVENTS = {
  userRegistered: 'user.registered',
  userUpdated: 'user.updated',
  exchangeRequested: 'exchange.requested',
  exchangeAccepted: 'exchange.accepted',
  exchangeDeclined: 'exchange.declined',
  exchangeCancelled: 'exchange.cancelled',
  exchangeCompleted: 'exchange.completed',
  exchangeDisputed: 'exchange.disputed',
  exchangeResolved: 'exchange.resolved',
  walletCredited: 'wallet.credited',
  mentorshipRequested: 'mentorship.requested',
  mentorshipResponded: 'mentorship.responded',
  mentorshipSessionScheduled: 'mentorship.session.scheduled',
  mentorshipFeedback: 'mentorship.feedback',
  problemResponded: 'problem.responded',
  problemSolved: 'problem.solved',
  experiencePublished: 'experience.published',
  experienceLiked: 'experience.liked',
  communityJoined: 'community.joined',
  communityPosted: 'community.posted',
  messageSent: 'message.sent',
  /** Published by notification-service when it stores a notification (browsers get it through the SSE stream). */
  notificationCreated: 'notification.created',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

export interface UserRegisteredEvent { userId: string; name: string; email: string; }
export interface NotificationCreatedEvent {
  userId: string;
  notification: { id: string; type: string; title: string; body: string; link?: string; createdAt: string };
}
