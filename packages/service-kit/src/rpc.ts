import { ClientProxy, ClientsModule, Transport } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { ServiceError } from './errors.js';
import { env, envInt } from './env.js';

/**
 * Request-response call over TCP (ClientProxy.send). Errors that the remote service
 * sent as { statusCode, message } come back as ServiceError with the same status.
 * Network problems or timeouts become 503 so callers can degrade gracefully.
 */
export async function rpc<T = unknown>(client: ClientProxy, pattern: object, payload: unknown, label: string, ms = 6000): Promise<T> {
  try {
    return await firstValueFrom(client.send<T>(pattern, payload ?? {}).pipe(timeout(ms)));
  } catch (error) {
    const e = error as { statusCode?: number; message?: string | string[] };
    if (typeof e?.statusCode === 'number') {
      throw new ServiceError(e.statusCode, Array.isArray(e.message) ? e.message.join('; ') : (e.message ?? 'Error'));
    }
    throw new ServiceError(503, `${label} is unavailable`);
  }
}

/** Register a TCP client whose host and port come from environment variables. */
export function tcpClient(token: string, prefix: string, defaultPort: number) {
  return ClientsModule.register([{
    name: token,
    transport: Transport.TCP,
    options: { host: env(`${prefix}_HOST`, '127.0.0.1'), port: envInt(`${prefix}_PORT`, defaultPort) },
  }]);
}
