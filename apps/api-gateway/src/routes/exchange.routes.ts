import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { EXCHANGE, WALLET, type Actor } from '@skillbridge/contracts';
import { Me } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

interface Ex { requesterId: string; providerId: string; participants: string[]; reviews?: { fromId: string }[] }

@Controller()
export class ExchangeRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Get('exchanges')
  async list(@Me() me: Actor, @Query() q: Record<string, string>) {
    const r = await this.gw.tcp<{ items: Ex[] }>('exchange', EXCHANGE.list, q, me);
    return { ...r, people: await this.gw.people(r.items.flatMap(e => e.participants)) };
  }
  /** Real-time exchange status (short polling, every ~4 s from the exchange page). */
  @Get('exchanges/:id/status') status(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('exchange', EXCHANGE.status, { id }, me); }

  @Get('exchanges/:id')
  async get(@Me() me: Actor, @Param('id') id: string) {
    const exchange = await this.gw.tcp<Ex>('exchange', EXCHANGE.get, { id }, me);
    return { exchange, people: await this.gw.people(exchange.participants) };
  }
  @Post('exchanges') create(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.create, b, me); }
  @Post('exchanges/:id/respond') @HttpCode(200) respond(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.respond, { ...b, id }, me); }
  @Post('exchanges/:id/cancel') @HttpCode(200) cancel(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.cancel, { ...b, id }, me); }
  @Post('exchanges/:id/confirm') @HttpCode(200) confirm(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('exchange', EXCHANGE.confirm, { id }, me); }
  @Post('exchanges/:id/dispute') @HttpCode(200) dispute(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.dispute, { ...b, id }, me); }
  @Post('exchanges/:id/review') @HttpCode(200) review(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.review, { ...b, id }, me); }

  // ---- Wallet ----
  @Get('wallet') wallet(@Me() me: Actor) { return this.gw.tcp('wallet', WALLET.get, {}, me); }
  @Get('wallet/transactions') txs(@Me() me: Actor, @Query() q: Record<string, string>) { return this.gw.tcp('wallet', WALLET.transactions, q, me); }
  /** Served over gRPC (contract: packages/contracts/proto/wallet.proto). */
  @Get('wallet/balance') balance(@Me() me: Actor) { return this.gw.balance(me.id); }
}
