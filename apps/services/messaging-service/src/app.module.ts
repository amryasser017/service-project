import { Module } from '@nestjs/common';
import { DatabaseModule, createHealthController } from '@skillbridge/service-kit';
import { MessagingController } from './messaging/messaging.controller.js';
import { MessagingService } from './messaging/messaging.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'messaging_db',
      setup: async db => {
        await db.collection('conversations').createIndex({ id: 1 }, { unique: true });
        await db.collection('conversations').createIndex({ key: 1 }, { unique: true });
        await db.collection('conversations').createIndex({ participantIds: 1, updatedAt: -1 });
        await db.collection('messages').createIndex({ id: 1 }, { unique: true });
        await db.collection('messages').createIndex({ conversationId: 1, createdAt: -1 });
        await db.collection('messages').createIndex({ senderId: 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } });
      },
    }),
  ],
  controllers: [createHealthController('messaging-service', 'tcp'), MessagingController],
  providers: [MessagingService],
})
export class AppModule {}
