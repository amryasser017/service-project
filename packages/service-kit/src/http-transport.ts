import { INestApplication, Logger } from '@nestjs/common';
import { BaseRpcContext, ClientProxy, CustomTransportStrategy, ReadPacket, Server, WritePacket } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { env } from './env.js';

/**
 * HTTP transport (serverless deployments such as Vercel).
 *
 * Locally SkillBridge services talk over TCP, gRPC and a Redis broker. Serverless platforms
 * only accept HTTP requests, so with TRANSPORT=http (or on Vercel) the same message patterns
 * travel as HTTP POST requests instead:
 *   - request/response  (ClientProxy.send  / @MessagePattern) -> POST {service}/_rpc
 *   - events / webhooks (ClientProxy.emit  / @EventPattern)   -> POST {service}/_events
 * The handlers are registered by Nest itself, so guards, pipes, interceptors and exception
 * filters run exactly as they do over TCP. Calls carry the shared INTERNAL_TOKEN.
 */
export const isHttpTransport = () => process.env.TRANSPORT === 'http' || process.env.VERCEL === '1';

const internalToken = () => env('INTERNAL_TOKEN', 'dev-internal-token-change-me');
const RPC_PATH = '/_rpc';
const EVENTS_PATH = '/_events';

/** Server side: a custom transport strategy that only collects Nest's message handlers. */
export class HttpRpcServer extends Server implements CustomTransportStrategy {
  constructor() { super(); this.transportId = Symbol('HTTP_RPC'); }
  listen(callback: () => void) { callback(); }
  close() { /* nothing to close: requests arrive through the HTTP app */ }
  on() { /* no transport-level events */ }
  unwrap<T>(): T { throw new Error('HttpRpcServer has no underlying client'); }

  /** Run a request/response handler; resolves with its value or rejects with { statusCode, message }. */
  async request(pattern: string, data: unknown): Promise<unknown> {
    const handler = this.getHandlerByPattern(pattern);
    if (!handler) throw { statusCode: 404, message: `No handler for ${pattern}` };
    const result = await handler(data, new BaseRpcContext([]));
    return lastValueFrom(this.transformToObservable(result), { defaultValue: undefined });
  }

  /** Deliver an event (webhook). Unknown events are ignored: every service receives every event. */
  async event(pattern: string, data: unknown): Promise<boolean> {
    const handler = this.getHandlerByPattern(pattern);
    if (!handler) return false;
    await this.handleEvent(pattern, { pattern, data }, new BaseRpcContext([]), handler);
    return true;
  }
}

function readBody(req: IncomingMessage): Promise<{ pattern?: string; data?: unknown }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', c => chunks.push(c as Buffer)).on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); }
    }).on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(body === undefined ? '' : JSON.stringify(body));
}

function authorised(req: IncomingMessage): boolean {
  const given = Buffer.from(String(req.headers['x-internal-token'] ?? ''));
  const expected = Buffer.from(internalToken());
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Mount /_rpc and /_events on the Nest HTTP app (call before app.init()). */
export function mountHttpTransport(app: INestApplication, server: HttpRpcServer) {
  const logger = new Logger('HttpTransport');
  const handle = (kind: 'rpc' | 'events') => async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') return send(res, 405, { statusCode: 405, message: 'POST only' });
    if (!authorised(req)) return send(res, 401, { statusCode: 401, message: 'Internal calls only' });
    let body: { pattern?: string; data?: unknown };
    try { body = await readBody(req); } catch { return send(res, 400, { statusCode: 400, message: 'Invalid JSON' }); }
    if (typeof body.pattern !== 'string') return send(res, 400, { statusCode: 400, message: 'pattern is required' });
    try {
      if (kind === 'events') return send(res, 202, { delivered: await server.event(body.pattern, body.data) });
      return send(res, 200, { response: await server.request(body.pattern, body.data) });
    } catch (err) {
      const e = err as { statusCode?: number; message?: unknown };
      const statusCode = typeof e?.statusCode === 'number' ? e.statusCode : 500;
      if (statusCode >= 500) logger.error(err instanceof Error ? err.stack : JSON.stringify(err));
      return send(res, 200, { err: { statusCode, message: e?.message ?? 'Internal server error' } });
    }
  };
  app.use(RPC_PATH, handle('rpc'));
  app.use(EVENTS_PATH, handle('events'));
}

async function post(url: string, body: unknown, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-token': internalToken() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 401) throw { statusCode: 503, message: 'Internal token rejected' };
  return res.json();
}

/**
 * Client side: a ClientProxy whose send()/emit() become HTTP POSTs to another service.
 * Registered through ClientsModule with { customClass: HttpRpcClient, options: { url } }.
 */
export class HttpRpcClient extends ClientProxy {
  constructor(private readonly options: { url: string; timeoutMs?: number; label?: string }) { super(); }
  connect() { return Promise.resolve(); }
  close() { /* stateless */ }
  unwrap<T>(): T { throw new Error('HttpRpcClient has no underlying client'); }

  protected publish(packet: ReadPacket, callback: (packet: WritePacket) => void): () => void {
    const pattern = this.normalizePattern(packet.pattern);
    post(`${this.options.url}${RPC_PATH}`, { pattern, data: packet.data }, this.options.timeoutMs ?? 30_000)
      .then(body => {
        const b = body as { response?: unknown; err?: unknown };
        if (b && 'err' in b && b.err) callback({ err: b.err, isDisposed: true });
        else callback({ response: b?.response, isDisposed: true });
      })
      .catch(() => callback({ err: { statusCode: 503, message: `${this.options.label ?? this.options.url} is unavailable` }, isDisposed: true }));
    return () => undefined;
  }

  protected async dispatchEvent<T = unknown>(packet: ReadPacket): Promise<T> {
    return post(`${this.options.url}${EVENTS_PATH}`, { pattern: this.normalizePattern(packet.pattern), data: packet.data }, 10_000) as Promise<T>;
  }
}

/**
 * Event fan-out over HTTP (webhooks): every event is POSTed to each subscriber listed in
 * EVENT_SUBSCRIBER_URLS (comma separated base URLs). Each subscriber runs only the
 * @EventPattern handlers it has; the others answer { delivered: false }.
 */
export class HttpEventFanoutClient extends ClientProxy {
  private readonly urls = env('EVENT_SUBSCRIBER_URLS', '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
  constructor() { super(); }
  connect() { return Promise.resolve(); }
  close() { /* stateless */ }
  unwrap<T>(): T { throw new Error('HttpEventFanoutClient has no underlying client'); }
  protected publish(_packet: ReadPacket, callback: (packet: WritePacket) => void): () => void {
    callback({ err: { statusCode: 501, message: 'The event bus only supports emit()' }, isDisposed: true });
    return () => undefined;
  }
  private readonly logger = new Logger('EventFanout');

  protected async dispatchEvent<T = unknown>(packet: ReadPacket): Promise<T> {
    const body = { pattern: this.normalizePattern(packet.pattern), data: packet.data };
    const results = await Promise.allSettled(this.urls.map(u => this.deliver(`${u}${EVENTS_PATH}`, body)));
    return results as T;
  }

  /**
   * At-least-once delivery: a subscriber that is cold-starting or briefly unavailable is retried
   * (3 attempts, growing pauses). Handlers are idempotent (dedupe keys, idempotency keys), so a
   * repeated delivery is harmless.
   */
  private async deliver(url: string, body: { pattern: string }): Promise<unknown> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': internalToken() },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15_000), // 3 attempts stay within the 60 s function limit
        });
        if (res.ok) return await res.json();
        lastError = new Error(`HTTP ${res.status}`);
        if (res.status === 401) break; // wrong internal token: retrying will not help
      } catch (e) { lastError = e; }
      if (attempt < 3) await new Promise(r => setTimeout(r, attempt * 1000));
    }
    this.logger.warn(`event ${body.pattern} not delivered to ${url}: ${(lastError as Error)?.message ?? lastError}`);
    throw lastError;
  }
}
