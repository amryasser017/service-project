import { Module } from '@nestjs/common';
import { CLIENTS, SERVICES } from '@skillbridge/contracts';
import { DatabaseModule, EventBusModule, tcpClient, createHealthController } from '@skillbridge/service-kit';
import { MentorshipController } from './mentorship/mentorship.controller.js';
import { MentorshipService } from './mentorship/mentorship.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'mentorship_db',
      setup: async db => {
        await db.collection('mentorships').createIndex({ id: 1 }, { unique: true });
        await db.collection('mentorships').createIndex({ participants: 1, updatedAt: -1 });
        await db.collection('sessions').createIndex({ id: 1 }, { unique: true });
        await db.collection('sessions').createIndex({ mentorshipId: 1, scheduledAt: 1 });
        await db.collection('sessions').createIndex({ mentorId: 1 });
      },
    }),
    EventBusModule.forRoot(),
    tcpClient(CLIENTS.PROFILE, 'PROFILE_SERVICE', SERVICES.profile.port),
  ],
  controllers: [createHealthController('mentorship-service', 'tcp'), MentorshipController],
  providers: [MentorshipService],
})
export class AppModule {}
