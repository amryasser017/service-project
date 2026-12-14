import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger, RpcExceptionFilter } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import type { RpcErrorShape } from '@skillbridge/contracts';
import { Observable, throwError } from 'rxjs';

/**
 * One error type for every service. It carries an HTTP-like status code so that
 * it can travel over HTTP (as a JSON body) and over TCP (as an RPC error object).
 */
export class ServiceError extends Error {
  constructor(public readonly statusCode: number, message: string) { super(message); }
  toJSON(): RpcErrorShape { return { statusCode: this.statusCode, message: this.message }; }
}

export const badRequest = (m: string) => new ServiceError(400, m);
export const unauthorized = (m = 'Authentication required') => new ServiceError(401, m);
export const forbidden = (m = 'You are not allowed to do this') => new ServiceError(403, m);
export const notFound = (m: string) => new ServiceError(404, m);
export const conflict = (m: string) => new ServiceError(409, m);
export const unavailable = (m: string) => new ServiceError(503, m);

function toShape(error: unknown): RpcErrorShape {
  if (error instanceof ServiceError) return error.toJSON();
  if (error instanceof HttpException) {
    const res = error.getResponse();
    const message = typeof res === 'string' ? res : ((res as { message?: string | string[] }).message ?? error.message);
    return { statusCode: error.getStatus(), message };
  }
  if (error instanceof RpcException) {
    const e = error.getError();
    if (typeof e === 'object' && e && 'statusCode' in e) return e as RpcErrorShape;
    return { statusCode: 500, message: String(e) };
  }
  const maybe = error as { statusCode?: number; message?: string };
  if (typeof maybe?.statusCode === 'number') return { statusCode: maybe.statusCode, message: maybe.message ?? 'Error' };
  return { statusCode: 500, message: 'Internal server error' };
}

/**
 * One filter for every transport. Over TCP the error becomes { statusCode, message }
 * (the caller maps it back to HTTP). Over HTTP it becomes a JSON body with that status.
 */
@Catch()
export class ServiceErrorFilter implements ExceptionFilter, RpcExceptionFilter<unknown> {
  private readonly logger = new Logger('ServiceError');
  catch(error: unknown, host: ArgumentsHost): any {
    const shape = toShape(error);
    if (shape.statusCode >= 500) this.logger.error(error instanceof Error ? error.stack : String(error));
    if (host.getType() === 'http') {
      const res = host.switchToHttp().getResponse<{ status: (c: number) => { json: (b: unknown) => void }; headersSent?: boolean }>();
      if (!res.headersSent) res.status(shape.statusCode).json(shape);
      return;
    }
    if (host.getType() === 'rpc') return throwError(() => shape);
    // WebSocket and others: let the framework handle it
    return throwError(() => shape);
  }
}

/** @deprecated kept for compatibility: both names point to the unified filter. */
export const HttpErrorFilter = ServiceErrorFilter;
export const RpcErrorFilter = ServiceErrorFilter;
