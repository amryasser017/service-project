import { Module } from '@nestjs/common';
import { CLIENTS, SERVICES } from '@skillbridge/contracts';
import { DatabaseModule, EventBusModule, tcpClient, createHealthController } from '@skillbridge/service-kit';
import { ExchangeController } from './exchange/exchange.controller.js';
import { ExchangeService } from './exchange/exchange.service.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'exchange_db',
      setup: async db => {
        const ex = db.collection('exchanges');
        await ex.createIndex({ id: 1 }, { unique: true });
        await ex.createIndex({ participants: 1, updatedAt: -1 });
        await ex.createIndex({ status: 1, updatedAt: -1 });
      },
    }),
    EventBusModule.forRoot(),
    // exchange-service is itself a client of two other services (service composition):
    tcpClient(CLIENTS.PROFILE, 'PROFILE_SERVICE', SERVICES.profile.port),
    tcpClient(CLIENTS.WALLET, 'WALLET_SERVICE', SERVICES.wallet.port),
  ],
  controllers: [createHealthController('exchange-service', 'tcp'), ExchangeController],
  providers: [ExchangeService],
})
export class AppModule {}
