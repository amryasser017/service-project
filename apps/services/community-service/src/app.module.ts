import { Module } from '@nestjs/common';
import { DatabaseModule, EventBusModule, createHealthController } from '@skillbridge/service-kit';
import { CommunityController } from './community/community.controller.js';
import { CommunityService } from './community/community.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'community_db',
      setup: async db => {
        await db.collection('groups').createIndex({ id: 1 }, { unique: true });
        await db.collection('groups').createIndex({ slug: 1 }, { unique: true });
        await db.collection('groups').createIndex({ 'members.userId': 1 });
        await db.collection('posts').createIndex({ id: 1 }, { unique: true });
        await db.collection('posts').createIndex({ groupId: 1, pinned: -1, createdAt: -1 });
      },
    }),
    EventBusModule.forRoot(),
  ],
  controllers: [createHealthController('community-service', 'tcp'), CommunityController],
  providers: [CommunityService],
})
export class AppModule {}
