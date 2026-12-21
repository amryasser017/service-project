import { fileURLToPath } from 'node:url';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { SERVICES } from '@skillbridge/contracts';
import { envInt, env } from '@skillbridge/service-kit';
import { AppModule } from './app.module.js';
import type { BootstrapOptions } from '@skillbridge/service-kit';

// The .proto contract is shared through the contracts package.
// wallet-service speaks three "languages": TCP (request-response from exchange-service
// and the gateway), gRPC (typed balance lookup) and Redis events (welcome credits).
/**
 * How wallet-service starts. Shared by src/main.ts (long-running server: local, Docker) and
 * api/index.js (Vercel serverless function), so both run exactly the same application.
 */
export const serviceOptions: BootstrapOptions = {
  name: SERVICES.wallet.name,
  module: AppModule,
  tcpPort: SERVICES.wallet.port,
  subscribeEvents: true,
  extra: app => {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.GRPC,
      options: {
        package: 'wallet',
        // Resolved lazily: gRPC is only used by the long-running (non-serverless) deployment.
        protoPath: fileURLToPath(import.meta.resolve('@skillbridge/contracts/proto/wallet.proto')),
        url: `${env('HOST', '0.0.0.0')}:${envInt('GRPC_PORT', SERVICES.wallet.grpcPort)}`,
      },
    });
  },
};
