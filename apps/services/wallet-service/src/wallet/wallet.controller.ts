import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { EventPattern, GrpcMethod, MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { EVENTS, WALLET, type Actor, type UserRegisteredEvent } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, requireActor, requireAdmin } from '@skillbridge/service-kit';
import { AdjustBalanceDto } from './dto/adjust-balance.dto.js';
import { HoldCreditsDto } from './dto/hold-credits.dto.js';
import { SettleHoldDto } from './dto/settle-hold.dto.js';
import { WalletService } from './wallet.service.js';

type WithActor<T = object> = T & { actor?: Actor };

@Controller()
@UseInterceptors(LoggingInterceptor)
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @MessagePattern(WALLET.health)
  health() { return { service: 'wallet-service', transport: 'tcp+grpc+redis', status: 'ok' }; }

  @MessagePattern(WALLET.get)
  @UseGuards(ActorGuard)
  get(@Payload() p: WithActor<{ userId?: string }>) {
    const actor = requireActor(p.actor);
    const userId = p.userId && actor.role === 'admin' ? p.userId : actor.id;
    return this.wallet.getAccount(userId);
  }

  @MessagePattern(WALLET.transactions)
  @UseGuards(ActorGuard)
  transactions(@Payload() p: WithActor<{ page?: number; pageSize?: number }>) {
    return this.wallet.transactions(requireActor(p.actor).id, p);
  }

  /** Internal: called by exchange-service when a learner books a credit session. */
  @MessagePattern(WALLET.hold)
  hold(@Payload(new ZodValidationPipe(HoldCreditsDto)) dto: HoldCreditsDto) { return this.wallet.hold(dto); }

  @MessagePattern(WALLET.capture)
  capture(@Payload(new ZodValidationPipe(SettleHoldDto)) dto: SettleHoldDto) { return this.wallet.capture(dto); }

  @MessagePattern(WALLET.release)
  release(@Payload(new ZodValidationPipe(SettleHoldDto)) dto: SettleHoldDto) { return this.wallet.release(dto); }

  @MessagePattern(WALLET.adjust)
  @UseGuards(ActorGuard)
  adjust(@Payload(new ZodValidationPipe(AdjustBalanceDto)) dto: AdjustBalanceDto) {
    requireAdmin(dto.actor);
    return this.wallet.adjust(dto, dto.actor!.id);
  }

  @MessagePattern(WALLET.ledger)
  @UseGuards(ActorGuard)
  ledger(@Payload() p: WithActor<{ page?: number; pageSize?: number; type?: string }>) {
    requireAdmin(p.actor);
    return this.wallet.ledger(p);
  }

  @MessagePattern(WALLET.stats)
  stats() { return this.wallet.stats(); }

  // gRPC: the method name matches "rpc GetBalance" in packages/contracts/proto/wallet.proto
  @GrpcMethod('WalletService', 'GetBalance')
  async getBalance(data: { userId: string }) {
    if (!data?.userId) throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'userId is required' });
    const a = await this.wallet.getAccount(data.userId);
    return { userId: a.userId, balance: a.balance, held: a.held, earned: a.earned, spent: a.spent };
  }

  // Broker: a new member receives starter credits so they can learn before they teach.
  @EventPattern(EVENTS.userRegistered)
  onUserRegistered(@Payload() e: UserRegisteredEvent) { return this.wallet.grantWelcome(e.userId); }

  // Broker: helping the community (an accepted solution) earns a contribution credit.
  @EventPattern(EVENTS.problemSolved)
  onProblemSolved(@Payload() e: { problemId: string; responseId: string; helperId: string; authorId: string; title: string }) {
    return this.wallet.grantContribution(e);
  }
}
