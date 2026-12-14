import { Controller } from '@nestjs/common';
import { EventPattern, GrpcMethod, MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { EVENTS, WALLET, type Actor, type UserRegisteredEvent } from '@skillbridge/contracts';
import { requireActor, requireAdmin } from '@skillbridge/service-kit';
import { WalletService } from './wallet.service.js';

type WithActor<T = object> = T & { actor?: Actor };

@Controller()
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @MessagePattern(WALLET.health)
  health() { return { service: 'wallet-service', transport: 'tcp+grpc+redis', status: 'ok' }; }

  @MessagePattern(WALLET.get)
  get(@Payload() p: WithActor<{ userId?: string }>) {
    const actor = requireActor(p.actor);
    const userId = p.userId && actor.role === 'admin' ? p.userId : actor.id;
    return this.wallet.getAccount(userId);
  }

  @MessagePattern(WALLET.transactions)
  transactions(@Payload() p: WithActor<{ page?: number; pageSize?: number }>) {
    return this.wallet.transactions(requireActor(p.actor).id, p);
  }

  /** Internal: called by exchange-service when a learner books a credit session. */
  @MessagePattern(WALLET.hold)
  hold(@Payload() p: unknown) { return this.wallet.hold(p); }

  @MessagePattern(WALLET.capture)
  capture(@Payload() p: unknown) { return this.wallet.capture(p); }

  @MessagePattern(WALLET.release)
  release(@Payload() p: unknown) { return this.wallet.release(p); }

  @MessagePattern(WALLET.adjust)
  adjust(@Payload() p: WithActor) {
    requireAdmin(p.actor);
    return this.wallet.adjust(p, p.actor!.id);
  }

  @MessagePattern(WALLET.ledger)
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
