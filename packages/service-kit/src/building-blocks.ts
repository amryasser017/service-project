import { CallHandler, CanActivate, ExecutionContext, Injectable, Logger, NestInterceptor, PipeTransform } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { Observable, tap } from 'rxjs';
import { ServiceError } from './errors.js';
import { parse, z } from './validation.js';

/**
 * Reusable NestJS building blocks used by every SkillBridge service controller.
 *  - DTO:          a class per request shape, with its validation rules in a static zod `schema`.
 *  - Pipe:         ZodValidationPipe turns an untrusted payload into a validated DTO instance.
 *  - Guard:        ActorGuard lets a handler run only for a signed-in user (identity forwarded by the gateway).
 *  - Interceptor:  LoggingInterceptor measures every handler (pattern or route + duration).
 */

/** A DTO class: instances carry the fields, the class carries the validation rules. */
export interface DtoClass<T extends object = object> {
  new (): T;
  readonly schema: z.ZodType;
}

/**
 * Pipe: validates the incoming payload against the DTO's schema and returns a DTO instance.
 * Invalid input stops here with 400 and the same messages as before (e.g. "body: Message cannot be empty").
 * The verified `actor` added by the API Gateway is kept on the DTO.
 */
@Injectable()
export class ZodValidationPipe<T extends object> implements PipeTransform<unknown, T> {
  constructor(private readonly dto: DtoClass<T>) {}
  transform(value: unknown): T {
    const data = parse(this.dto.schema, value) as object;
    const actor = (value as { actor?: Actor } | null)?.actor;
    return Object.assign(new this.dto(), data, actor ? { actor } : {});
  }
}

/**
 * Guard: the handler needs a signed-in user. Over RPC (TCP or HTTP transport) the API Gateway puts
 * the verified identity in the payload as `actor`; over HTTP it sends x-user-id + the internal token.
 */
@Injectable()
export class ActorGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const id = ctx.getType() === 'http'
      ? ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers['x-user-id']
      : ctx.switchToRpc().getData<{ actor?: Actor } | undefined>()?.actor?.id;
    if (!id) throw new ServiceError(401, 'Authentication required');
    return true;
  }
}

/** Interceptor: logs which handler ran and how long it took (and failures with their status). */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Handler');
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = Date.now();
    const what = ctx.getType() === 'http'
      ? (() => { const r = ctx.switchToHttp().getRequest<{ method: string; url: string }>(); return `${r.method} ${r.url}`; })()
      : `${ctx.getClass().name}.${ctx.getHandler().name}`;
    return next.handle().pipe(tap({
      next: () => undefined,
      complete: () => this.logger.log(`${what} ${Date.now() - started}ms`),
      error: (e: { statusCode?: number }) => this.logger.warn(`${what} failed (${e?.statusCode ?? 500}) ${Date.now() - started}ms`),
    }));
  }
}

/** Pipe: route ids such as "exp_ab12cd34" must be short and contain only letters, digits, "_" and "-". */
@Injectable()
export class ParseIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new ServiceError(400, 'Invalid id');
    return value;
  }
}
