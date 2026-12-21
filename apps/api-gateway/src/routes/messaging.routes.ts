import { Body, Controller, Get, HttpCode, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { MESSAGING, PROFILE, type Actor } from '@skillbridge/contracts';
import { Me } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

@Controller('conversations')
export class MessagingRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Get()
  async list(@Me() me: Actor) {
    const r = await this.gw.tcp<{ items: { participantIds: string[] }[] }>('messaging', MESSAGING.conversations, {}, me);
    const people = await this.gw.people(r.items.flatMap(c => c.participantIds));
    return { ...r, people };
  }

  /** Open (find or create) a conversation with another member. */
  @Post()
  async open(@Me() me: Actor, @Body() b: Record<string, unknown>) {
    // DEF-001 (CS442 QA): the other member must exist before a conversation is created.
    if (typeof b?.userId === 'string' && b.userId !== me.id) {
      const found = await this.gw.tcp<unknown[]>('profile', PROFILE.batch, { ids: [b.userId] });
      if (!found.length) throw new NotFoundException('User not found');
    }
    const conversation = await this.gw.tcp<{ participantIds: string[] }>('messaging', MESSAGING.open, b, me);
    return { conversation, people: await this.gw.people(conversation.participantIds) };
  }

  @Get('unread') unread(@Me() me: Actor) { return this.gw.tcp('messaging', MESSAGING.unread, {}, me); }

  @Get(':id')
  async get(@Me() me: Actor, @Param('id') id: string, @Query('before') before?: string) {
    const [conversation, messages] = await Promise.all([
      this.gw.tcp<{ participantIds: string[] }>('messaging', MESSAGING.get, { id }, me),
      this.gw.tcp('messaging', MESSAGING.messages, { id, before }, me),
    ]);
    const people = await this.gw.people(conversation.participantIds);
    return { conversation, messages, people };
  }

  /**
   * Real-time chat (long polling): held open by messaging-service until a newer message exists
   * (max 25 s). The client re-polls immediately with the returned cursor.
   */
  @Get(':id/poll')
  poll(@Me() me: Actor, @Param('id') id: string, @Query('after') after?: string) {
    return this.gw.tcp('messaging', MESSAGING.poll, { id, after }, me, 30_000);
  }

  /** Send a message; the other participant's open long poll returns it within about a second. */
  @Post(':id/messages')
  async send(@Me() me: Actor, @Param('id') id: string, @Body() b: { body?: string; clientId?: string }) {
    const result = await this.gw.tcp<{ message: unknown }>('messaging', MESSAGING.send, { conversationId: id, body: b?.body, clientId: b?.clientId }, me);
    return result.message;
  }

  @Post(':id/read') @HttpCode(200) read(@Me() me: Actor, @Param('id') id: string) { return this.gw.tcp('messaging', MESSAGING.read, { id }, me); }
}
