import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { envInt } from '@skillbridge/service-kit';
import { JwtGuard } from './core/auth.js';
import { ClientsCoreModule } from './core/clients.module.js';
import { GatewayService } from './core/gateway.service.js';
import { rateLimit, RequestLogger } from './core/middleware.js';
import { EventsBridge } from './realtime/events.controller.js';
import { RealtimeGateway } from './realtime/realtime.gateway.js';
import { AdminRoutes } from './routes/admin.routes.js';
import { AuthRoutes } from './routes/auth.routes.js';
import { CommunityRoutes } from './routes/community.routes.js';
import { ExchangeRoutes } from './routes/exchange.routes.js';
import { HealthRoutes } from './routes/health.routes.js';
import { KnowledgeRoutes } from './routes/knowledge.routes.js';
import { MentorshipRoutes } from './routes/mentorship.routes.js';
import { MessagingRoutes } from './routes/messaging.routes.js';
import { AiRoutes, CompositionRoutes, MediaRoutes, NotificationRoutes } from './routes/misc.routes.js';
import { ProfileRoutes } from './routes/profile.routes.js';

@Module({
  imports: [ClientsCoreModule],
  controllers: [
    HealthRoutes, AuthRoutes, ProfileRoutes, ExchangeRoutes, KnowledgeRoutes, MentorshipRoutes, CommunityRoutes,
    MessagingRoutes, NotificationRoutes, AiRoutes, MediaRoutes, CompositionRoutes, AdminRoutes, EventsBridge,
  ],
  providers: [GatewayService, RealtimeGateway, { provide: APP_GUARD, useClass: JwtGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLogger).forRoutes('*path');
    // Limits are configurable per environment (a QA environment may run many logins per minute).
    consumer.apply(rateLimit(envInt('RATE_LIMIT_AUTH_PER_MIN', 20), 60_000)).forRoutes('auth/login', 'auth/register');
    consumer.apply(rateLimit(envInt('RATE_LIMIT_AI_PER_MIN', 12), 60_000)).forRoutes('ai/*path');
  }
}
