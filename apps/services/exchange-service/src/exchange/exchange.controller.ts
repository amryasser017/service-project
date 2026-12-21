import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EXCHANGE, type Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor, requireAdmin } from '@skillbridge/service-kit';
import { ExchangeService } from './exchange.service.js';
import { CreateExchangeDto } from './dto/create-exchange.dto.js';
import { RespondExchangeDto } from './dto/respond-exchange.dto.js';
import { CancelExchangeDto } from './dto/cancel-exchange.dto.js';
import { DisputeExchangeDto } from './dto/dispute-exchange.dto.js';
import { ReviewExchangeDto } from './dto/review-exchange.dto.js';

type P = Record<string, unknown> & { actor?: Actor };

@Controller()
@UseInterceptors(LoggingInterceptor)
export class ExchangeController {
  constructor(private readonly exchanges: ExchangeService) {}

  @MessagePattern(EXCHANGE.health) health() { return { service: 'exchange-service', transport: 'tcp', status: 'ok' }; }
  @MessagePattern(EXCHANGE.create) @UseGuards(ActorGuard) create(@Payload(new ZodValidationPipe(CreateExchangeDto)) dto: CreateExchangeDto) { return this.exchanges.create(requireActor(dto.actor), dto); }
  @MessagePattern(EXCHANGE.list) @UseGuards(ActorGuard) list(@Payload() p: P) { return this.exchanges.list(requireActor(p.actor), p); }
  @MessagePattern(EXCHANGE.status) @UseGuards(ActorGuard) status(@Payload() p: P) { return this.exchanges.status(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.get) @UseGuards(ActorGuard) get(@Payload() p: P) { return this.exchanges.getVisible(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.respond) @UseGuards(ActorGuard) respond(@Payload(new ZodValidationPipe(RespondExchangeDto)) dto: RespondExchangeDto) { return this.exchanges.respond(requireActor(dto.actor), dto); }
  @MessagePattern(EXCHANGE.cancel) @UseGuards(ActorGuard) cancel(@Payload(new ZodValidationPipe(CancelExchangeDto)) dto: CancelExchangeDto) { return this.exchanges.cancel(requireActor(dto.actor), dto); }
  @MessagePattern(EXCHANGE.confirm) @UseGuards(ActorGuard) confirm(@Payload() p: P) { return this.exchanges.confirm(requireActor(p.actor), String(p.id)); }
  @MessagePattern(EXCHANGE.dispute) @UseGuards(ActorGuard) dispute(@Payload(new ZodValidationPipe(DisputeExchangeDto)) dto: DisputeExchangeDto) { return this.exchanges.dispute(requireActor(dto.actor), dto); }
  @MessagePattern(EXCHANGE.review) @UseGuards(ActorGuard) review(@Payload(new ZodValidationPipe(ReviewExchangeDto)) dto: ReviewExchangeDto) { return this.exchanges.review(requireActor(dto.actor), dto); }
  @MessagePattern(EXCHANGE.resolve) resolve(@Payload() p: P) { requireAdmin(p.actor); return this.exchanges.resolve(p.actor!, p); }
  @MessagePattern(EXCHANGE.adminList) adminList(@Payload() p: P) { requireAdmin(p.actor); return this.exchanges.adminList(p); }
  @MessagePattern(EXCHANGE.stats) stats() { return this.exchanges.stats(); }
}
