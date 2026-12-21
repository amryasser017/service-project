import { ClientProxy, ClientsModule, Transport } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { ServiceError } from './errors.js';
import { env, envInt } from './env.js';
import { HttpRpcClient, isHttpTransport } from './http-transport.js';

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

/**
 * Register a client for another service. Locally it is a TCP client (host and port from the
 * environment); in HTTP mode (Vercel) the same ClientProxy API is served by HttpRpcClient,
 * which POSTs to {PREFIX}_URL/_rpc.
 */
export function tcpClient(token: string, prefix: string, defaultPort: number) {
  if (isHttpTransport()) return ClientsModule.register([httpClientOptions(token, prefix)]);
  return ClientsModule.register([{
    name: token,
    transport: Transport.TCP,
    options: { host: env(`${prefix}_HOST`, '127.0.0.1'), port: envInt(`${prefix}_PORT`, defaultPort) },
  }]);
}

/** ClientsModule options for an HTTP-transport client to the service at {PREFIX}_URL. */
export function httpClientOptions(token: string, prefix: string) {
  return { name: token, customClass: HttpRpcClient, options: { url: env(`${prefix}_URL`, '').replace(/\/$/, ''), label: prefix.toLowerCase().replace(/_service$/, '-service') } };
}
