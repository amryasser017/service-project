import { CanActivate, createParamDecorator, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Actor } from '@skillbridge/contracts';
import { env, ServiceError, verifyJwt } from '@skillbridge/service-kit';

const PUBLIC_KEY = 'isPublic';
const ADMIN_KEY = 'adminOnly';
/** Route can be used without signing in (the actor is still attached when a token is present). */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Route requires the admin role. */
export const AdminOnly = () => SetMetadata(ADMIN_KEY, true);

export type AuthedRequest = { headers: Record<string, string | string[] | undefined>; actor?: Actor; path?: string; query?: Record<string, unknown> };

export function actorFromToken(token: string | undefined): Actor | null {
  if (!token) return null;
  const claims = verifyJwt(token, env('JWT_SECRET', 'dev-jwt-secret-change-me'));
  return claims ? { id: claims.sub, role: claims.role, name: claims.name } : null;
}

/**
 * Global guard: authentication happens ONCE, here at the gateway. Services trust the
 * identity the gateway forwards (TCP payload "actor" or x-user-* headers + internal token).
 */
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const header = req.headers.authorization;
    let token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : undefined;
    // EventSource (SSE) cannot send headers: stream endpoints accept ?access_token= instead.
    if (!token && req.path?.endsWith('/stream') && typeof req.query?.access_token === 'string') token = req.query.access_token;
    const actor = actorFromToken(token);
    if (actor) req.actor = actor;
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets)) return true;
    if (!actor) throw new ServiceError(401, token ? 'Your session has expired, please sign in again' : 'Please sign in to continue');
    if (this.reflector.getAllAndOverride<boolean>(ADMIN_KEY, targets) && actor.role !== 'admin') throw new ServiceError(403, 'Administrator access required');
    return true;
  }
}

export const Me = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<AuthedRequest>().actor;
  if (!actor) throw new ServiceError(401, 'Please sign in to continue');
  return actor;
});
export const MaybeMe = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor | undefined => ctx.switchToHttp().getRequest<AuthedRequest>().actor);
