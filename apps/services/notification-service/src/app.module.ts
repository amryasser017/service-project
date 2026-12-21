import { Module } from '@nestjs/common';
import { createHealthController, DatabaseModule, EventBusModule } from '@skillbridge/service-kit';
import { NotificationsController } from './notifications/notifications.controller.js';
import { NotificationsService } from './notifications/notifications.service.js';
import { NotificationStreamController } from './notifications/notifications.stream.controller.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'notification_db',
      setup: async db => {
        const n = db.collection('notifications');
        await n.createIndex({ id: 1 }, { unique: true });
        await n.createIndex({ userId: 1, createdAt: -1 });
        await n.createIndex({ dedupeKey: 1 }, { unique: true, sparse: true });
        // Keep notifications for 180 days.
        await n.createIndex({ createdAtDate: 1 }, { expireAfterSeconds: 180 * 86400 });
      },
    }),
    EventBusModule.forRoot(),
  ],
  controllers: [NotificationsController, NotificationStreamController, createHealthController('notification-service', 'tcp + sse')],
  providers: [NotificationsService],
})
export class AppModule {}
