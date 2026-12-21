import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, Res, Delete } from '@nestjs/common';
import { COMMUNITY, EXCHANGE, MENTORSHIP, MESSAGING, NOTIFICATION, PROFILE, WALLET, type Actor } from '@skillbridge/contracts';
import { ServiceError } from '@skillbridge/service-kit';
import type { Request, Response } from 'express';
import { Readable } from 'node:stream';
import { Me, Public } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

@Controller('notifications')
export class NotificationRoutes {
  constructor(private readonly gw: GatewayService) {}
  @Get() list(@Me() me: Actor, @Query() q: Record<string, string>) { return this.gw.tcp('notification', NOTIFICATION.list, q, me); }

  /**
   * Real-time notifications (Server-Sent Events). The gateway authenticates the user (token in
   * ?access_token= because EventSource cannot send headers) and pipes the event stream produced
   * by notification-service straight to the browser.
   */
  @Get('stream')
  async stream(@Me() me: Actor, @Query('since') since: string | undefined, @Req() req: Request, @Res() res: Response) {
    const abort = new AbortController();
    req.on('close', () => abort.abort());
    const url = `${this.gw.url('notificationHttp')}/notifications/stream${since ? `?since=${encodeURIComponent(since)}` : ''}`;
    const lastEventId = req.headers['last-event-id'];
    let upstream: globalThis.Response;
    try {
      upstream = await fetch(url, { headers: { ...this.gw.identityHeaders(me), accept: 'text/event-stream', ...(typeof lastEventId === 'string' ? { 'last-event-id': lastEventId } : {}) }, signal: abort.signal });
    } catch {
      throw new ServiceError(503, 'Notification service is unavailable');
    }
    if (!upstream.ok || !upstream.body) throw new ServiceError(502, 'Notification stream is unavailable');
    res.status(200);
    res.setHeader('content-type', 'text/event-stream; charset=utf-8');
    res.setHeader('cache-control', 'no-cache, no-transform');
    res.setHeader('x-accel-buffering', 'no');
    res.flushHeaders();
    try {
      for await (const chunk of upstream.body as unknown as AsyncIterable<Uint8Array>) res.write(chunk);
    } catch { /* client went away or upstream ended */ }
    res.end();
  }
  @Post('read-all') @HttpCode(200) readAll(@Me() me: Actor) { return this.gw.tcp('notification', NOTIFICATION.readAll, {}, me); }
  @Post(':id/read') @HttpCode(200) read(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('notification', NOTIFICATION.read, { id }, me); }
}

@Controller('ai')
export class AiRoutes {
  constructor(private readonly gw: GatewayService) {}
  @Get('status') status(@Me() me: Actor) { return this.gw.http('ai', 'GET', '/ai/status', { actor: me }); }
  @Post('experience-assist') @HttpCode(200) experience(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('ai', 'POST', '/ai/experience-assist', { body: b, actor: me, timeoutMs: 70000 }); }
  @Post('learning-path') @HttpCode(200) learning(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('ai', 'POST', '/ai/learning-path', { body: b, actor: me, timeoutMs: 70000 }); }
  @Post('match-explain') @HttpCode(200) match(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('ai', 'POST', '/ai/match-explain', { body: b, actor: me, timeoutMs: 70000 }); }

  /** Composition: AI (or offline) understanding of the problem + knowledge-service search for related experiences. */
  @Post('problem-assist') @HttpCode(200)
  async problem(@Me() me: Actor, @Body() b: { title?: string; description?: string; field?: string }) {
    const assist = await this.gw.http<{ source: string; notice?: string; result: { keywords: string[]; category: string } }>('ai', 'POST', '/ai/problem-assist', { body: b, actor: me, timeoutMs: 70000 });
    const text = `${b?.title ?? ''} ${assist.result.keywords.join(' ')}`;
    const related = await this.gw.soft(this.gw.http<{ items: { authorId: string }[] }>('knowledge', 'GET', '/search/related', { query: { text } }), { items: [] });
    return { ...assist, related: related.items, people: await this.gw.people(related.items.map(r => r.authorId)) };
  }
}

/** Media is streamed through the gateway (no buffering) so the browser still talks to ONE address. */
@Controller('media')
export class MediaRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Post()
  async upload(@Me() me: Actor, @Req() req: Request) {
    const res = await fetch(`${this.gw.url('media')}/media`, {
      method: 'POST',
      headers: {
        ...this.gw.identityHeaders(me),
        'content-type': req.headers['content-type'] ?? 'application/octet-stream',
        'content-length': req.headers['content-length'] ?? '0',
        'x-file-name': String(req.headers['x-file-name'] ?? 'attachment'),
      },
      body: Readable.toWeb(req) as ReadableStream,
      duplex: 'half',
    } as RequestInit).catch(() => { throw new ServiceError(503, 'Media service is unavailable'); });
    const payload = await res.json().catch(() => ({ message: 'Upload failed' }));
    if (!res.ok) throw new ServiceError(res.status, (payload as { message?: string }).message ?? 'Upload failed');
    return payload;
  }

  @Public() @Get(':id')
  async stream(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    const upstream = await fetch(`${this.gw.url('media')}/media/${encodeURIComponent(id)}`, {
      headers: { ...this.gw.identityHeaders(null), ...(req.headers.range ? { range: req.headers.range } : {}) },
    }).catch(() => null);
    if (!upstream) return res.status(503).json({ statusCode: 503, message: 'Media service is unavailable' });
    res.status(upstream.status);
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control', 'content-disposition']) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    if (!upstream.body) return res.end();
    Readable.fromWeb(upstream.body as never).pipe(res);
  }

  @Delete(':id') remove(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('media', 'DELETE', `/media/${encodeURIComponent(id)}`, { actor: me }); }
}

/** Composed endpoints: one request from the browser, several services behind it. */
@Controller()
export class CompositionRoutes {
  private publicStats: { value: unknown; at: number } | null = null;
  constructor(private readonly gw: GatewayService) {}

  @Get('dashboard')
  async dashboard(@Me() me: Actor) {
    const s = this.gw.soft.bind(this.gw);
    const [profile, wallet, exchanges, mentorships, notifications, unreadMessages, matches, communities] = await Promise.all([
      s(this.gw.tcp('profile', PROFILE.me, {}, me), null),
      s(this.gw.tcp('wallet', WALLET.get, {}, me), null),
      s(this.gw.tcp<{ items: { participants: string[]; status: string }[] }>('exchange', EXCHANGE.list, { status: 'open' }, me), { items: [] }),
      s(this.gw.tcp<{ items: { participants: string[] }[] }>('mentorship', MENTORSHIP.list, {}, me), { items: [] }),
      s(this.gw.tcp('notification', NOTIFICATION.list, { limit: 6 }, me), { items: [], unread: 0 }),
      s(this.gw.tcp('messaging', MESSAGING.unread, {}, me), { total: 0, conversations: 0 }),
      s(this.gw.tcp<{ items: { person: { userId: string } }[] }>('profile', PROFILE.matches, {}, me), { items: [] }),
      s(this.gw.tcp('community', COMMUNITY.mine, {}, me), { items: [] }),
    ]);
    const fields = ((profile as { fields?: string[] } | null)?.fields ?? []);
    const [experiences, problems] = await Promise.all([
      s(this.gw.http<{ items: { authorId: string }[] }>('knowledge', 'GET', '/experiences', { query: { pageSize: 4, sort: 'popular' } }), { items: [] }),
      s(this.gw.http<{ items: { authorId: string }[] }>('knowledge', 'GET', '/problems', { query: { pageSize: 4, status: 'open', ...(fields[0] ? { q: fields[0] } : {}) } }), { items: [] }),
    ]);
    const topMatches = matches.items.slice(0, 3);
    const people = await this.gw.people([
      ...exchanges.items.flatMap(e => e.participants), ...mentorships.items.flatMap(m => m.participants),
      ...experiences.items.map(e => e.authorId), ...problems.items.map(p => p.authorId),
    ]);
    return { profile, wallet, exchanges: exchanges.items, mentorships: mentorships.items.filter((m: any) => ['pending', 'active'].includes(m.status)), notifications, unreadMessages, matches: topMatches, communities: communities.items, experiences: experiences.items, problems: problems.items, people };
  }

  /** Landing-page numbers, cached for one minute so browsing never hammers the services. */
  @Public() @Get('stats/public')
  async stats() {
    if (this.publicStats && Date.now() - this.publicStats.at < 60_000) return this.publicStats.value;
    const s = this.gw.soft.bind(this.gw);
    const [profiles, knowledge, exchanges, community] = await Promise.all([
      s(this.gw.tcp<{ people: number; mentors: number; skillsOffered: number }>('profile', PROFILE.stats), null),
      s(this.gw.http<{ experiences: number; caseStudies: number; problems: number; solved: number }>('knowledge', 'GET', '/stats'), null),
      s(this.gw.tcp<{ byStatus: Record<string, number> }>('exchange', EXCHANGE.stats), null),
      s(this.gw.tcp<{ groups: number }>('community', COMMUNITY.stats), null),
    ]);
    const value = {
      members: profiles?.people ?? 0, mentors: profiles?.mentors ?? 0, skills: profiles?.skillsOffered ?? 0,
      experiences: (knowledge?.experiences ?? 0) + (knowledge?.caseStudies ?? 0), problemsSolved: knowledge?.solved ?? 0,
      exchangesCompleted: exchanges?.byStatus?.completed ?? 0, communities: community?.groups ?? 0,
      updatedAt: new Date().toISOString(),
    };
    this.publicStats = { value, at: Date.now() };
    return value;
  }
}
