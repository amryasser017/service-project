import { Logger } from '@nestjs/common';
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { MESSAGING, type Actor } from '@skillbridge/contracts';
import type { Server, Socket } from 'socket.io';
import { actorFromToken } from '../core/auth.js';
import { corsOrigins } from '../core/cors.js';
import { GatewayService } from '../core/gateway.service.js';

interface Conversation { id: string; participantIds: string[] }
interface SendResult { message: { id: string; conversationId: string; senderId: string; body: string; createdAt: string; clientId?: string }; conversation: Conversation; duplicate: boolean }

/**
 * Live layer of SkillBridge (Socket.IO), hosted inside the API Gateway like the Week 7 ChatGateway,
 * but authenticated and private:
 *  - each socket proves who it is with the same JWT as the REST API (handshake auth.token)
 *  - every user joins a private room "user:<id>"; messages go only to the conversation participants
 *  - message history is persisted by messaging-service (TCP) before it is delivered
 *  - notifications created by notification-service arrive through Redis and are pushed here
 */
@WebSocketGateway({ cors: { origin: corsOrigins(), credentials: true }, pingInterval: 20000 })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger('Realtime');
  /** userId -> number of open tabs (presence). */
  private readonly online = new Map<string, number>();

  constructor(private readonly gw: GatewayService) {}

  private actor(client: Socket): Actor { return client.data.actor as Actor; }

  handleConnection(client: Socket) {
    const token = (client.handshake.auth?.token as string | undefined) ?? undefined;
    const actor = actorFromToken(token);
    if (!actor) {
      client.emit('session:error', { message: 'Please sign in again' });
      client.disconnect(true);
      return;
    }
    client.data.actor = actor;
    void client.join(`user:${actor.id}`);
    const tabs = (this.online.get(actor.id) ?? 0) + 1;
    this.online.set(actor.id, tabs);
    if (tabs === 1) this.server.emit('presence', { userId: actor.id, online: true });
  }

  handleDisconnect(client: Socket) {
    const actor = client.data.actor as Actor | undefined;
    if (!actor) return;
    const tabs = (this.online.get(actor.id) ?? 1) - 1;
    if (tabs <= 0) {
      this.online.delete(actor.id);
      this.server.emit('presence', { userId: actor.id, online: false });
    } else this.online.set(actor.id, tabs);
  }

  isOnline(userId: string) { return this.online.has(userId); }
  onlineCount() { return this.online.size; }

  @SubscribeMessage('presence:query')
  presence(@MessageBody() ids: string[]) {
    return (Array.isArray(ids) ? ids.slice(0, 200) : []).filter(id => this.online.has(id));
  }

  /** Join the room of one conversation after checking membership with messaging-service. */
  @SubscribeMessage('conversation:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() conversationId: string) {
    try {
      const c = await this.gw.tcp<Conversation>('messaging', MESSAGING.get, { id: String(conversationId) }, this.actor(client));
      await client.join(`conv:${c.id}`);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  @SubscribeMessage('conversation:leave')
  async leave(@ConnectedSocket() client: Socket, @MessageBody() conversationId: string) {
    await client.leave(`conv:${String(conversationId)}`);
    return { ok: true };
  }

  /** Persist first (TCP to messaging-service), then deliver to every participant. The ack tells the sender it is saved. */
  @SubscribeMessage('message:send')
  async send(@ConnectedSocket() client: Socket, @MessageBody() data: { conversationId: string; body: string; clientId?: string }) {
    try {
      const result = await this.gw.tcp<SendResult>('messaging', MESSAGING.send, {
        conversationId: String(data?.conversationId ?? ''), body: String(data?.body ?? ''), clientId: data?.clientId,
      }, this.actor(client));
      if (!result.duplicate) this.deliver(result);
      return { ok: true, message: result.message };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  deliver(result: SendResult) {
    for (const userId of result.conversation.participantIds) {
      this.server.to(`user:${userId}`).emit('message:new', { message: result.message, conversation: result.conversation });
    }
  }

  /** "Sara is typing…" goes to everyone in the conversation except the sender (broadcast). */
  @SubscribeMessage('typing')
  typing(@ConnectedSocket() client: Socket, @MessageBody() conversationId: string) {
    const a = this.actor(client);
    client.to(`conv:${String(conversationId)}`).emit('typing', { conversationId, userId: a.id, name: a.name });
  }

  @SubscribeMessage('conversation:read')
  async read(@ConnectedSocket() client: Socket, @MessageBody() conversationId: string) {
    try {
      await this.gw.tcp('messaging', MESSAGING.read, { id: String(conversationId) }, this.actor(client));
      this.server.to(`conv:${String(conversationId)}`).emit('conversation:read', { conversationId, userId: this.actor(client).id, at: new Date().toISOString() });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  emitToUser(userId: string, event: string, payload: unknown) { this.server?.to(`user:${userId}`).emit(event, payload); }
}
