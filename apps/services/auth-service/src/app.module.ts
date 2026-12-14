import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createHealthController, DatabaseModule, EventBusModule, InternalOnlyGuard } from '@skillbridge/service-kit';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'auth_db',
      setup: async db => {
        await db.collection('accounts').createIndex({ id: 1 }, { unique: true });
        await db.collection('accounts').createIndex({ email: 1 }, { unique: true });
      },
    }),
    EventBusModule.forRoot(),
  ],
  controllers: [createHealthController('auth-service', 'http'), AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: InternalOnlyGuard }],
})
export class AppModule {}
