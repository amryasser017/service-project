import { fileURLToPath } from 'node:url';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { SERVICES } from '@skillbridge/contracts';
import { bootstrapService, envInt, env } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';

// The .proto contract is shared through the contracts package.
const protoPath = fileURLToPath(import.meta.resolve('@skillbridge/contracts/proto/wallet.proto'));

// wallet-service speaks three "languages": TCP (request-response from exchange-service
// and the gateway), gRPC (typed balance lookup) and Redis events (welcome credits).
await bootstrapService({
  name: SERVICES.wallet.name,
  module: AppModule,
  tcpPort: SERVICES.wallet.port,
  subscribeEvents: true,
  extra: app => {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.GRPC,
      options: {
        package: 'wallet',
        protoPath,
        url: `${env('HOST', '0.0.0.0')}:${envInt('GRPC_PORT', SERVICES.wallet.grpcPort)}`,
      },
    });
  },
});
