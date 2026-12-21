import { Inject, Injectable, OnModuleInit, Optional } from '@nestjs/common';
import type { ClientGrpc, ClientProxy } from '@nestjs/microservices';
import { CLIENTS, PROFILE, SERVICES, WALLET, type Actor } from '@skillbridge/contracts';
import { env, rpc, ServiceError } from '@skillbridge/service-kit';
import { firstValueFrom, timeout, type Observable } from 'rxjs';

export type TcpService = 'profile' | 'exchange' | 'wallet' | 'mentorship' | 'community' | 'messaging' | 'notification';
export type HttpService = 'auth' | 'knowledge' | 'ai' | 'media' | 'notificationHttp';

interface WalletGrpc { getBalance(data: { userId: string }): Observable<{ userId: string; balance: number; held: number; earned: number; spent: number }> }
export interface PersonSummary { userId: string; name: string; headline: string; avatarHue: number; careerStage: string; location: string; yearsExperience: number; mentor: boolean; rating: number }

const LABEL: Record<TcpService | HttpService, string> = {
  profile: 'Profile service', exchange: 'Exchange service', wallet: 'Wallet service', mentorship: 'Mentorship service',
  community: 'Community service', messaging: 'Messaging service', notification: 'Notification service',
  auth: 'Authentication service', knowledge: 'Knowledge service', ai: 'AI service', media: 'Media service', notificationHttp: 'Notification service',
};

/**
 * The routing core of the API Gateway. It knows WHERE each capability lives and HOW to
 * talk to it (HTTP, TCP message patterns or gRPC). Controllers never know transports.
 */
@Injectable()
export class GatewayService implements OnModuleInit {
  private readonly tcpClients: Record<TcpService, ClientProxy>;
  private readonly internalToken = env('INTERNAL_TOKEN', 'dev-internal-token-change-me');
  private walletGrpc!: WalletGrpc;
  private readonly urls: Record<HttpService, string> = {
    auth: env('AUTH_SERVICE_URL', `http://127.0.0.1:${SERVICES.auth.port}`),
    knowledge: env('KNOWLEDGE_SERVICE_URL', `http://127.0.0.1:${SERVICES.knowledge.port}`),
    ai: env('AI_SERVICE_URL', `http://127.0.0.1:${SERVICES.ai.port}`),
    media: env('MEDIA_SERVICE_URL', `http://127.0.0.1:${SERVICES.media.port}`),
    // The notification-service is reached over TCP for queries and over HTTP for the SSE stream.
    notificationHttp: env('NOTIFICATION_SERVICE_URL', `http://127.0.0.1:${SERVICES.notification.httpPort}`),
  };

  constructor(
    @Inject(CLIENTS.PROFILE) profile: ClientProxy, @Inject(CLIENTS.EXCHANGE) exchange: ClientProxy,
    @Inject(CLIENTS.WALLET) wallet: ClientProxy, @Inject(CLIENTS.MENTORSHIP) mentorship: ClientProxy,
    @Inject(CLIENTS.COMMUNITY) community: ClientProxy, @Inject(CLIENTS.MESSAGING) messaging: ClientProxy,
    @Inject(CLIENTS.NOTIFICATION) notification: ClientProxy,
    @Optional() @Inject(CLIENTS.WALLET_GRPC) private readonly grpc: ClientGrpc | null,
  ) {
    this.tcpClients = { profile, exchange, wallet, mentorship, community, messaging, notification };
  }

  onModuleInit() { if (this.grpc) this.walletGrpc = this.grpc.getService<WalletGrpc>('WalletService'); }

  /** TCP: send a message pattern; the actor travels inside the payload. */
  tcp<T = any>(service: TcpService, pattern: object, data: Record<string, unknown> = {}, actor?: Actor | null, timeoutMs?: number): Promise<T> {
    return rpc<T>(this.tcpClients[service], pattern, { ...data, ...(actor ? { actor } : {}) }, LABEL[service], timeoutMs);
  }

  /** HTTP: forward to a REST service with the verified identity in internal headers. */
  async http<T = any>(service: HttpService, method: string, path: string, opts: { body?: unknown; actor?: Actor | null; query?: Record<string, unknown>; timeoutMs?: number } = {}): Promise<T> {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== '') params.set(k, String(v));
    const qs = params.toString();
    let res: Response;
    try {
      res = await fetch(`${this.urls[service]}${path}${qs ? `?${qs}` : ''}`, {
        method,
        headers: { ...this.identityHeaders(opts.actor), ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}) },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
      });
    } catch (e) {
      if ((e as Error).name === 'TimeoutError') throw new ServiceError(504, `${LABEL[service]} did not answer in time`);
      throw new ServiceError(503, `${LABEL[service]} is unavailable`);
    }
    let payload: unknown;
    try { payload = await res.json(); } catch { throw new ServiceError(502, `${LABEL[service]} returned an invalid response`); }
    if (!res.ok) {
      const p = payload as { message?: string | string[] };
      throw new ServiceError(res.status, Array.isArray(p?.message) ? p.message.join('; ') : (p?.message ?? 'Request failed'));
    }
    return payload as T;
  }

  identityHeaders(actor?: Actor | null): Record<string, string> {
    return {
      'x-internal-token': this.internalToken,
      ...(actor ? { 'x-user-id': actor.id, 'x-user-role': actor.role, 'x-user-name': encodeURIComponent(actor.name ?? '') } : {}),
    };
  }
  url(service: HttpService) { return this.urls[service]; }

  /** gRPC: typed balance lookup against wallet.proto (HTTP mode: the wallet.get pattern). */
  async balance(userId: string) {
    if (!this.walletGrpc) {
      const a = await this.tcp<{ userId: string; balance: number; held: number; earned: number; spent: number }>('wallet', WALLET.get, {}, { id: userId, role: 'user' });
      return { userId: a.userId, balance: a.balance, held: a.held, earned: a.earned, spent: a.spent };
    }
    try {
      return await firstValueFrom(this.walletGrpc.getBalance({ userId }).pipe(timeout(4000)));
    } catch {
      throw new ServiceError(503, 'Wallet service is unavailable');
    }
  }

  /**
   * API composition: services return only user IDs (each service owns its own data).
   * The gateway resolves them to people in ONE batch call to profile-service.
   */
  async people(ids: (string | undefined | null)[]): Promise<Record<string, PersonSummary>> {
    const unique = [...new Set(ids.filter((x): x is string => !!x))];
    if (!unique.length) return {};
    try {
      const list = await this.tcp<PersonSummary[]>('profile', PROFILE.batch, { ids: unique });
      return Object.fromEntries(list.map(p => [p.userId, p]));
    } catch {
      return {}; // degrade gracefully: the page still renders without names
    }
  }

  /** Run a call and return a fallback value if the service is down (partial responses). */
  async soft<T>(promise: Promise<T>, fallback: T): Promise<T> {
    try { return await promise; } catch { return fallback; }
  }
}
