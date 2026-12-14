import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { COMMUNITY, type Actor } from '@skillbridge/contracts';
import { MaybeMe, Me, Public } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

interface Post { authorId: string; replies: { authorId: string }[]; attendees: string[] }

@Controller('communities')
export class CommunityRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Public() @Get() list(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.gw.tcp('community', COMMUNITY.list, q, me); }
  @Get('mine') mine(@Me() me: Actor) { return this.gw.tcp('community', COMMUNITY.mine, {}, me); }
  @Public() @Get(':idOrSlug')
  async get(@Param('idOrSlug') idOrSlug: string, @Query('kind') kind: string | undefined, @MaybeMe() me?: Actor) {
    const group = await this.gw.tcp<{ id: string; ownerId: string; memberIds: string[] }>('community', COMMUNITY.get, { idOrSlug }, me);
    const posts = await this.gw.tcp<{ items: Post[] }>('community', COMMUNITY.posts, { id: group.id, kind }, me);
    const people = await this.gw.people([group.ownerId, ...group.memberIds, ...posts.items.flatMap(p => [p.authorId, ...p.replies.map(r => r.authorId)])]);
    return { group, posts: posts.items, people };
  }
  @Post() create(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('community', COMMUNITY.create, b, me); }
  @Patch(':id') update(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('community', COMMUNITY.update, { ...b, id }, me); }
  @Delete(':id') remove(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('community', COMMUNITY.remove, { id }, me); }
  @Post(':id/join') @HttpCode(200) join(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('community', COMMUNITY.join, { id }, me); }
  @Post(':id/leave') @HttpCode(200) leave(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('community', COMMUNITY.leave, { id }, me); }
  @Post(':id/posts') post(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('community', COMMUNITY.createPost, { ...b, id }, me); }
  @Post('posts/:postId/replies') reply(@Me() me: Actor, @Param('postId') postId: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('community', COMMUNITY.reply, { ...b, postId }, me); }
  @Post('posts/:postId/rsvp') @HttpCode(200) rsvp(@Me() me: Actor, @Param('postId') postId: string) { return this.gw.tcp('community', COMMUNITY.rsvp, { postId }, me); }
  @Delete('posts/:postId') removePost(@Me() me: Actor, @Param('postId') postId: string) { return this.gw.tcp('community', COMMUNITY.removePost, { postId }, me); }
}
