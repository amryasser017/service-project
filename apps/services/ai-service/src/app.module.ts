import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createHealthController, DatabaseModule, InternalOnlyGuard } from '@skillbridge/service-kit';
import { AiController } from './ai/ai.controller.js';
import { AiService } from './ai/ai.service.js';
import { BudgetService } from './ai/budget.service.js';
import { ClaudeClient } from './ai/claude.client.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'ai_db',
      setup: async db => {
        await db.collection('cache').createIndex({ key: 1 }, { unique: true });
        await db.collection('cache').createIndex({ createdAtDate: 1 }, { expireAfterSeconds: 30 * 86400 });
        await db.collection('usage').createIndex({ at: -1 });
        await db.collection('usage').createIndex({ userId: 1, day: 1 });
      },
    }),
  ],
  controllers: [createHealthController('ai-service', 'http'), AiController],
  providers: [AiService, BudgetService, ClaudeClient, { provide: APP_GUARD, useClass: InternalOnlyGuard }],
})
export class AppModule {}
