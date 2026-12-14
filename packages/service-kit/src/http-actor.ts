import { CanActivate, createParamDecorator, ExecutionContext, Injectable } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { timingSafeEqual } from 'node:crypto';
import { env } from './env.js';
import { ServiceError } from './errors.js';

/**
 * HTTP services sit behind the API Gateway. The gateway verifies the JWT and forwards
 * the identity in x-user-* headers, together with a shared INTERNAL_TOKEN. Requests
 * without the internal token are rejected, so nobody can forge an identity by calling
 * a service port directly.
 */
@Injectable()
export class InternalOnlyGuard implements CanActivate {
  private readonly token = Buffer.from(env('INTERNAL_TOKEN', 'dev-internal-token-change-me'));
  canActivate(ctx: ExecutionContext): boolean {
    if (ctx.getType() !== 'http') return true;
    const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; path?: string; url?: string }>();
    if ((req.path ?? req.url ?? '').startsWith('/health')) return true;
    const given = Buffer.from(req.headers['x-internal-token'] ?? '');
    if (given.length !== this.token.length || !timingSafeEqual(given, this.token)) {
      throw new ServiceError(401, 'Requests must come through the API Gateway');
    }
    return true;
  }
}

function readActor(ctx: ExecutionContext): Actor | null {
  const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
  const id = req.headers['x-user-id'];
  if (!id) return null;
  const role = req.headers['x-user-role'] === 'admin' ? 'admin' : 'user';
  const name = req.headers['x-user-name'] ? decodeURIComponent(req.headers['x-user-name']) : undefined;
  return { id, role, name };
}

/** The signed-in user, or throws 401. */
export const CurrentActor = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor => {
  const actor = readActor(ctx);
  if (!actor) throw new ServiceError(401, 'Authentication required');
  return actor;
});

/** The signed-in user if any (public pages that personalise when logged in). */
export const OptionalActor = createParamDecorator((_: unknown, ctx: ExecutionContext): Actor | null => readActor(ctx));

export function requireAdmin(actor: Actor | null | undefined): void {
  if (!actor || actor.role !== 'admin') throw new ServiceError(403, 'Administrator access required');
}

/** For TCP payloads: { actor } must be present. */
export function requireActor(actor: Actor | null | undefined): Actor {
  if (!actor?.id) throw new ServiceError(401, 'Authentication required');
  return actor;
}
