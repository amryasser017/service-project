import { Global, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CLIENTS, SERVICES } from '@skillbridge/contracts';
import { env, envInt, HttpEventFanoutClient, httpClientOptions, isHttpTransport, redisTransportOptions } from '@skillbridge/service-kit';
import { fileURLToPath } from 'node:url';

const http = isHttpTransport();
// Local: TCP. HTTP mode (Vercel): the same ClientProxy API over HTTP POST to {PREFIX}_URL/_rpc.
const tcp = (name: string, prefix: string, port: number) => http ? httpClientOptions(name, prefix) : ({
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
      // gRPC needs HTTP/2 connections, which serverless platforms do not offer: in HTTP mode the
      // balance is read with the wallet TCP pattern instead (see GatewayService.balance).
      ...(http ? [] : [{
        name: CLIENTS.WALLET_GRPC, transport: Transport.GRPC as const,
        options: {
          package: 'wallet',
          protoPath: fileURLToPath(import.meta.resolve('@skillbridge/contracts/proto/wallet.proto')),
          url: `${env('WALLET_SERVICE_HOST', '127.0.0.1')}:${envInt('WALLET_GRPC_PORT', SERVICES.wallet.grpcPort)}`,
        },
      }]),
      http ? { name: CLIENTS.EVENT_BUS, customClass: HttpEventFanoutClient }
        : { name: CLIENTS.EVENT_BUS, transport: Transport.REDIS as const, options: redisTransportOptions() },
    ]),
  ],
  exports: [ClientsModule],
})
export class ClientsCoreModule {}
