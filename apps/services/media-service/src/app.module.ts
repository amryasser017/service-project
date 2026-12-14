import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createHealthController, DatabaseModule, InternalOnlyGuard } from '@skillbridge/service-kit';
import { MediaController } from './media/media.controller.js';
import { MediaService } from './media/media.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'media_db',
      setup: async db => { await db.collection('files').createIndex({ id: 1 }, { unique: true }); await db.collection('files').createIndex({ ownerId: 1 }); },
    }),
  ],
  controllers: [createHealthController('media-service', 'http'), MediaController],
  providers: [MediaService, { provide: APP_GUARD, useClass: InternalOnlyGuard }],
})
export class AppModule {}
