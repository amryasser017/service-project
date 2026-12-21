/**
 * Service registry: the name of every SkillBridge service, the transport the
 * API Gateway uses to reach it and its default local port.
 * The browser never sees these ports; it only talks to the API Gateway.
 */
export const SERVICES = {
  auth: { name: 'auth-service', transport: 'http', port: 4101 },
  profile: { name: 'profile-service', transport: 'tcp', port: 4102 },
  exchange: { name: 'exchange-service', transport: 'tcp', port: 4103 },
  wallet: { name: 'wallet-service', transport: 'tcp', port: 4104, grpcPort: 5104 },
  knowledge: { name: 'knowledge-service', transport: 'http', port: 4105 },
  mentorship: { name: 'mentorship-service', transport: 'tcp', port: 4106 },
  community: { name: 'community-service', transport: 'tcp', port: 4107 },
  messaging: { name: 'messaging-service', transport: 'tcp', port: 4108 },
  notification: { name: 'notification-service', transport: 'tcp', port: 4109, httpPort: 4119 },
  ai: { name: 'ai-service', transport: 'http', port: 4110 },
  media: { name: 'media-service', transport: 'http', port: 4111 },
} as const;

export type ServiceKey = keyof typeof SERVICES;

/** Injection tokens for NestJS ClientProxy instances (TCP and broker). */
export const CLIENTS = {
  PROFILE: 'PROFILE_SERVICE',
  EXCHANGE: 'EXCHANGE_SERVICE',
  WALLET: 'WALLET_SERVICE',
  WALLET_GRPC: 'WALLET_GRPC',
  MENTORSHIP: 'MENTORSHIP_SERVICE',
  COMMUNITY: 'COMMUNITY_SERVICE',
  MESSAGING: 'MESSAGING_SERVICE',
  NOTIFICATION: 'NOTIFICATION_SERVICE',
  EVENT_BUS: 'EVENT_BUS',
} as const;
