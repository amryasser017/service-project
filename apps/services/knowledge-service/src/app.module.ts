import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createHealthController, DatabaseModule, EventBusModule, InternalOnlyGuard } from '@skillbridge/service-kit';
import { ExperiencesController } from './knowledge/experiences.controller.js';
import { ProblemsController } from './knowledge/problems.controller.js';
import { ReportsController } from './knowledge/reports.controller.js';
import { KnowledgeService } from './knowledge/knowledge.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'knowledge_db',
      setup: async db => {
        const exp = db.collection('experiences');
        await exp.createIndex({ id: 1 }, { unique: true });
        await exp.createIndex({ status: 1, createdAt: -1 });
        await exp.createIndex({ authorId: 1 });
        await exp.createIndex(
          { title: 'text', summary: 'text', challenge: 'text', approach: 'text', lessons: 'text', tags: 'text', field: 'text' },
          { weights: { title: 10, tags: 8, field: 5, summary: 4, challenge: 3, lessons: 2, approach: 1 }, name: 'experience_text' },
        );
        const prob = db.collection('problems');
        await prob.createIndex({ id: 1 }, { unique: true });
        await prob.createIndex({ status: 1, createdAt: -1 });
        await prob.createIndex({ title: 'text', context: 'text', challenge: 'text', tags: 'text', field: 'text' }, { name: 'problem_text' });
        const res = db.collection('responses');
        await res.createIndex({ id: 1 }, { unique: true });
        await res.createIndex({ targetType: 1, targetId: 1, createdAt: 1 });
        await db.collection('reports').createIndex({ id: 1 }, { unique: true });
        await db.collection('saves').createIndex({ userId: 1, experienceId: 1 }, { unique: true });
      },
    }),
    EventBusModule.forRoot(),
  ],
  controllers: [createHealthController('knowledge-service', 'http'), ExperiencesController, ProblemsController, ReportsController],
  providers: [KnowledgeService, { provide: APP_GUARD, useClass: InternalOnlyGuard }],
})
export class AppModule {}
