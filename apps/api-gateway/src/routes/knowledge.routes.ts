import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { MaybeMe, Me, Public } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

type WithAuthors = { items: { authorId: string }[] };
const enc = encodeURIComponent;

/** Experience Legacy + Problems: REST forwarding to knowledge-service, plus author enrichment. */
@Controller()
export class KnowledgeRoutes {
  constructor(private readonly gw: GatewayService) {}

  private async withPeople<T extends WithAuthors>(p: Promise<T>) {
    const r = await p;
    return { ...r, people: await this.gw.people(r.items.map(i => i.authorId)) };
  }

  // Experiences
  @Public() @Get('experiences') list(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.withPeople(this.gw.http<WithAuthors>('knowledge', 'GET', '/experiences', { query: q, actor: me })); }
  @Public() @Get('experiences/facets') facets() { return this.gw.http('knowledge', 'GET', '/experiences/facets'); }
  @Get('experiences/saved') saved(@Me() me: Actor) { return this.withPeople(this.gw.http<WithAuthors>('knowledge', 'GET', '/experiences/saved', { actor: me })); }
  @Public() @Get('experiences/:id')
  async get(@Param('id') id: string, @MaybeMe() me?: Actor) {
    const [experience, comments] = await Promise.all([
      this.gw.http<{ authorId: string; tags: string[]; field: string; title: string }>('knowledge', 'GET', `/experiences/${enc(id)}`, { actor: me }),
      this.gw.http<WithAuthors>('knowledge', 'GET', `/experiences/${enc(id)}/comments`),
    ]);
    const related = await this.gw.soft(this.gw.http<{ items: { id: string; authorId: string }[] }>('knowledge', 'GET', '/search/related', { query: { text: `${experience.title} ${experience.tags.join(' ')} ${experience.field}` } }), { items: [] });
    const relatedItems = related.items.filter(r => r.id !== id).slice(0, 3);
    const people = await this.gw.people([experience.authorId, ...comments.items.map(c => c.authorId), ...relatedItems.map(r => r.authorId)]);
    return { experience, comments: comments.items, related: relatedItems, people };
  }
  @Post('experiences') create(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', '/experiences', { body: b, actor: me }); }
  @Patch('experiences/:id') update(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'PATCH', `/experiences/${enc(id)}`, { body: b, actor: me }); }
  @Delete('experiences/:id') remove(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'DELETE', `/experiences/${enc(id)}`, { actor: me }); }
  @Post('experiences/:id/like') @HttpCode(200) like(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'POST', `/experiences/${enc(id)}/like`, { actor: me }); }
  @Post('experiences/:id/save') @HttpCode(200) save(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'POST', `/experiences/${enc(id)}/save`, { actor: me }); }
  @Post('experiences/:id/comments') comment(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', `/experiences/${enc(id)}/comments`, { body: b, actor: me }); }

  // Problems
  @Public() @Get('problems') problems(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.withPeople(this.gw.http<WithAuthors>('knowledge', 'GET', '/problems', { query: q, actor: me })); }
  @Public() @Get('problems/:id')
  async problem(@Param('id') id: string, @MaybeMe() me?: Actor) {
    const [problem, responses, related] = await Promise.all([
      this.gw.http<{ authorId: string }>('knowledge', 'GET', `/problems/${enc(id)}`, { actor: me }),
      this.gw.http<WithAuthors>('knowledge', 'GET', `/problems/${enc(id)}/responses`),
      this.gw.soft(this.gw.http<WithAuthors>('knowledge', 'GET', `/problems/${enc(id)}/related`), { items: [] }),
    ]);
    const people = await this.gw.people([problem.authorId, ...responses.items.map(r => r.authorId), ...related.items.map(r => r.authorId)]);
    return { problem, responses: responses.items, related: related.items, people };
  }
  @Post('problems') createProblem(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', '/problems', { body: b, actor: me }); }
  @Patch('problems/:id') updateProblem(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'PATCH', `/problems/${enc(id)}`, { body: b, actor: me }); }
  @Delete('problems/:id') removeProblem(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'DELETE', `/problems/${enc(id)}`, { actor: me }); }
  @Post('problems/:id/follow') @HttpCode(200) follow(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'POST', `/problems/${enc(id)}/follow`, { actor: me }); }
  @Post('problems/:id/responses') respond(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', `/problems/${enc(id)}/responses`, { body: b, actor: me }); }
  @Post('problems/:id/accept') @HttpCode(200) accept(@Me() me: Actor, @Param('id') id: string, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', `/problems/${enc(id)}/accept`, { body: b, actor: me }); }
  @Post('responses/:id/helpful') @HttpCode(200) helpful(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'POST', `/responses/${enc(id)}/helpful`, { actor: me }); }
  @Delete('responses/:id') removeResponse(@Me() me: Actor, @Param('id') id: string) { return this.gw.http('knowledge', 'DELETE', `/responses/${enc(id)}`, { actor: me }); }

  @Public() @Get('search/related') related(@Query('text') text: string) { return this.withPeople(this.gw.http<WithAuthors>('knowledge', 'GET', '/search/related', { query: { text } })); }
  @Post('reports') report(@Me() me: Actor, @Body() b: unknown) { return this.gw.http('knowledge', 'POST', '/reports', { body: b, actor: me }); }
}
