import { isHttpTransport } from '@skillbridge/service-kit';
import { Controller, Get } from '@nestjs/common';
import { COMMUNITY, EXCHANGE, MENTORSHIP, MESSAGING, NOTIFICATION, PROFILE, SERVICES, WALLET } from '@skillbridge/contracts';
import { Public } from '../core/auth.js';
import { GatewayService, type HttpService, type TcpService } from '../core/gateway.service.js';

/** Health of the whole mesh: every service is checked over the transport the gateway really uses. */
@Public()
@Controller('health')
export class HealthRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Get()
  async all() {
    const tcp: [TcpService, object][] = [
      ['profile', PROFILE.health], ['exchange', EXCHANGE.health], ['wallet', WALLET.health], ['mentorship', MENTORSHIP.health],
      ['community', COMMUNITY.health], ['messaging', MESSAGING.health], ['notification', NOTIFICATION.health],
    ];
    const http = ['auth', 'knowledge', 'ai', 'media'] as const satisfies readonly HttpService[];
    const time = async (fn: () => Promise<unknown>) => {
      const t = performance.now();
      try { await fn(); return { status: 'up', latencyMs: Math.round(performance.now() - t) }; } catch { return { status: 'down', latencyMs: Math.round(performance.now() - t) }; }
    };
    const results = await Promise.all([
      ...tcp.map(async ([s, p]) => ({ service: SERVICES[s].name, transport: isHttpTransport() ? 'http' : 'tcp', ...(await time(() => this.gw.tcp(s, p))) })),
      ...http.map(async s => ({ service: SERVICES[s].name, transport: 'http', ...(await time(() => this.gw.http(s, 'GET', '/health', { timeoutMs: 3000 }))) })),
      ...(isHttpTransport() ? [] : [(async () => ({ service: 'wallet-service (gRPC)', transport: 'grpc', ...(await time(() => this.gw.balance('health-probe'))) }))()]),
    ]);
    const down = results.filter(r => r.status === 'down').length;
    return { gateway: 'up', status: down === 0 ? 'healthy' : down < results.length ? 'degraded' : 'down', services: results, time: new Date().toISOString() };
  }
}
