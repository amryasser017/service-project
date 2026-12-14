import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { MENTORSHIP, type Actor } from '@skillbridge/contracts';
import { Me } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

@Controller('mentorships')
export class MentorshipRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Get()
  async list(@Me() me: Actor, @Query() q: Record<string, string>) {
    const r = await this.gw.tcp<{ items: { participants: string[] }[] }>('mentorship', MENTORSHIP.list, q, me);
    return { ...r, people: await this.gw.people(r.items.flatMap(i => i.participants)) };
  }
  @Get(':id')
  async get(@Me() me: Actor, @Param('id') id: string) {
    const mentorship = await this.gw.tcp<{ participants: string[] }>('mentorship', MENTORSHIP.get, { id }, me);
    return { mentorship, people: await this.gw.people(mentorship.participants) };
  }
  @Post() request(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.request, b, me); }
  @Post(':id/respond') @HttpCode(200) respond(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.respond, { ...b, id }, me); }
  @Post(':id/end') @HttpCode(200) end(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.end, { ...b, id }, me); }
  @Post(':id/sessions') schedule(@Me() me: Actor, @Param('id') id: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.schedule, { ...b, id }, me); }
  @Patch('sessions/:sessionId') updateSession(@Me() me: Actor, @Param('sessionId') sessionId: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.updateSession, { ...b, sessionId }, me); }
  @Post('sessions/:sessionId/feedback') feedback(@Me() me: Actor, @Param('sessionId') sessionId: string, @Body() b: Record<string, unknown>) { return this.gw.tcp('mentorship', MENTORSHIP.feedback, { ...b, sessionId }, me); }
}
