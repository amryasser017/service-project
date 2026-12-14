import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { COMMUNITY, EXCHANGE, MENTORSHIP, PROFILE, WALLET, type Actor } from '@skillbridge/contracts';
import { AdminOnly, Me } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

/** Administration. AdminOnly is enforced at the gateway AND re-checked by each service (defence in depth). */
@AdminOnly()
@Controller('admin')
export class AdminRoutes {
  constructor(private readonly gw: GatewayService, private readonly realtime: RealtimeGateway) {}

  @Get('overview')
  async overview(@Me() me: Actor) {
    const s = this.gw.soft.bind(this.gw);
    const [accounts, profiles, knowledge, exchanges, wallet, mentorship, community, ai] = await Promise.all([
      s(this.gw.http('auth', 'GET', '/auth/stats', { actor: me }), null),
      s(this.gw.tcp('profile', PROFILE.stats), null),
      s(this.gw.http('knowledge', 'GET', '/stats', { actor: me }), null),
      s(this.gw.tcp('exchange', EXCHANGE.stats), null),
      s(this.gw.tcp('wallet', WALLET.stats), null),
      s(this.gw.tcp('mentorship', MENTORSHIP.stats), null),
      s(this.gw.tcp('community', COMMUNITY.stats), null),
      s(this.gw.http('ai', 'GET', '/ai/status', { actor: me }), null),
    ]);
    return { accounts, profiles, knowledge, exchanges, wallet, mentorship, community, ai, realtime: { onlineUsers: this.realtime.onlineCount() } };
  }

  @Get('users') users(@Me() me: Actor, @Query() q: Record<string, string>) { return this.gw.http('auth', 'GET', '/auth/accounts', { actor: me, query: q }); }
  @Patch('users/:id') updateUser(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('auth', 'PATCH', `/auth/accounts/${encodeURIComponent(id)}`, { actor: me, body: b }); }

  @Get('reports')
  async reports(@Me() me: Actor, @Query('status') status?: string) {
    const r = await this.gw.http<{ items: { reporterId: string }[] }>('knowledge', 'GET', '/reports', { actor: me, query: { status } });
    return { ...r, people: await this.gw.people(r.items.map(i => i.reporterId)) };
  }
  @Patch('reports/:id') resolveReport(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'PATCH', `/reports/${encodeURIComponent(id)}`, { actor: me, body: b }); }

  @Get('content')
  async content(@Me() me: Actor, @Query() q: Record<string, string>) {
    const r = await this.gw.http<{ experiences: { authorId: string }[]; problems: { authorId: string }[] }>('knowledge', 'GET', '/admin/content', { actor: me, query: q });
    return { ...r, people: await this.gw.people([...r.experiences, ...r.problems].map(i => i.authorId)) };
  }
  /** Hide or restore content; community posts live in another service, so the gateway routes accordingly. */
  @Patch('content/:type/:id')
  moderate(@Me() me: Actor, @Param('type') type: string, @Param('id') id: string, @Body() b: { status?: string }) {
    if (type === 'community_post') return this.gw.tcp('community', COMMUNITY.removePost, { postId: id }, me);
    return this.gw.http('knowledge', 'PATCH', `/moderation/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, { actor: me, body: b });
  }

  @Get('exchanges')
  async exchanges(@Me() me: Actor, @Query('status') status?: string) {
    const r = await this.gw.tcp<{ items: { participants: string[] }[] }>('exchange', EXCHANGE.adminList, { status }, me);
    return { ...r, people: await this.gw.people(r.items.flatMap(e => e.participants)) };
  }
  @Post('exchanges/:id/resolve') @HttpCode(200) resolve(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('exchange', EXCHANGE.resolve, { ...b, id }, me); }

  @Get('ledger')
  async ledger(@Me() me: Actor, @Query() q: Record<string, string>) {
    const r = await this.gw.tcp<{ items: { userId: string }[] }>('wallet', WALLET.ledger, q, me);
    return { ...r, people: await this.gw.people(r.items.map(i => i.userId)) };
  }
  @Post('wallet/adjust') @HttpCode(200) adjust(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('wallet', WALLET.adjust, b, me); }

  @Post('categories') createCategory(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('profile', PROFILE.createCategory, b, me); }
  @Delete('categories/:id') deleteCategory(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('profile', PROFILE.deleteCategory, { id }, me); }
  @Delete('communities/:id') archiveCommunity(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('community', COMMUNITY.remove, { id }, me); }
}
