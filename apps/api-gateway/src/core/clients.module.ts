import { Global, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CLIENTS, SERVICES } from '@skillbridge/contracts';
import { env, envInt, redisTransportOptions } from '@skillbridge/service-kit';
import { fileURLToPath } from 'node:url';

const tcp = (name: string, prefix: string, port: number) => ({
  name, transport: Transport.TCP as const,
  options: { host: env(`${prefix}_HOST`, '127.0.0.1'), port: envInt(`${prefix}_PORT`, port) },
});

/** Every downstream connection the gateway owns, configured from the environment. */
@Global()
@Module({
  imports: [
    ClientsModule.register([
      tcp(CLIENTS.PROFILE, 'PROFILE_SERVICE', SERVICES.profile.port),
      tcp(CLIENTS.EXCHANGE, 'EXCHANGE_SERVICE', SERVICES.exchange.port),
      tcp(CLIENTS.WALLET, 'WALLET_SERVICE', SERVICES.wallet.port),
      tcp(CLIENTS.MENTORSHIP, 'MENTORSHIP_SERVICE', SERVICES.mentorship.port),
      tcp(CLIENTS.COMMUNITY, 'COMMUNITY_SERVICE', SERVICES.community.port),
      tcp(CLIENTS.MESSAGING, 'MESSAGING_SERVICE', SERVICES.messaging.port),
      tcp(CLIENTS.NOTIFICATION, 'NOTIFICATION_SERVICE', SERVICES.notification.port),
      {
        name: CLIENTS.WALLET_GRPC, transport: Transport.GRPC,
        options: {
          package: 'wallet',
          protoPath: fileURLToPath(import.meta.resolve('@skillbridge/contracts/proto/wallet.proto')),
          url: `${env('WALLET_SERVICE_HOST', '127.0.0.1')}:${envInt('WALLET_GRPC_PORT', SERVICES.wallet.grpcPort)}`,
        },
      },
      { name: CLIENTS.EVENT_BUS, transport: Transport.REDIS, options: redisTransportOptions() },
    ]),
  ],
  exports: [ClientsModule],
})
export class ClientsCoreModule {}
