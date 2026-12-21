import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EXCHANGE, type Actor } from '@skillbridge/contracts';
import { requireActor, requireAdmin } from '@skillbridge/service-kit';
import { ExchangeService } from './exchange.service.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
export class ExchangeController {
  constructor(private readonly exchanges: ExchangeService) {}

  @MessagePattern(EXCHANGE.health) health() { return { service: 'exchange-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(EXCHANGE.create) create(@Payload() p: P) { return this.exchanges.create(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.list) list(@Payload() p: P) { return this.exchanges.list(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.status) status(@Payload() p: P) { return this.exchanges.status(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.get) get(@Payload() p: P) { return this.exchanges.getVisible(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.respond) respond(@Payload() p: P) { return this.exchanges.respond(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.cancel) cancel(@Payload() p: P) { return this.exchanges.cancel(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.confirm) confirm(@Payload() p: P) { return this.exchanges.confirm(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.dispute) dispute(@Payload() p: P) { return this.exchanges.dispute(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.review) review(@Payload() p: P) { return this.exchanges.review(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.resolve) resolve(@Payload() p: P) { requireAdmin(p.actor); return this.exchanges.resolve(p.actor!, p); }
  @MessagePattern(EXCHANGE.adminList) adminList(@Payload() p: P) { requireAdmin(p.actor); return this.exchanges.adminList(p); }
  @MessagePattern(EXCHANGE.stats) stats() { return this.exchanges.stats(); }
}
