import { Module } from '@nestjs/common';
import { DatabaseModule, EventBusModule, createHealthController } from '@skillbridge/service-kit';
import { WalletController } from './wallet/wallet.controller.js';
import { WalletService } from './wallet/wallet.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'wallet_db',
      setup: async db => {
        await db.collection('accounts').createIndex({ userId: 1 }, { unique: true });
        await db.collection('transactions').createIndex({ id: 1 }, { unique: true });
        await db.collection('transactions').createIndex({ userId: 1, createdAt: -1 });
        await db.collection('transactions').createIndex({ idempotencyKey: 1 }, { unique: true, sparse: true });
        await db.collection('holds').createIndex({ id: 1 }, { unique: true });
        await db.collection('holds').createIndex({ idempotencyKey: 1 }, { unique: true });
      },
    }),
    EventBusModule.forRoot(),
  ],
  controllers: [createHealthController('wallet-service', 'tcp'), WalletController],
  providers: [WalletService],
})
export class AppModule {}
