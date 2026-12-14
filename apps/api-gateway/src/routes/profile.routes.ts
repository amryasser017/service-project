import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { MENTORSHIP, PROFILE, type Actor } from '@skillbridge/contracts';
import { MaybeMe, Me, Public } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

@Controller()
export class ProfileRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Get('profiles/me') me(@Me() me: Actor) { return this.gw.tcp('profile', PROFILE.me, {}, me); }
  @Patch('profiles/me') update(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('profile', PROFILE.update, b, me); }
  @Post('profiles/me/skills') addSkill(@Me() me: Actor, @Body() b: Record<string, unknown>) { return this.gw.tcp('profile', PROFILE.addSkill, { kind: b?.kind, skill: b?.skill }, me); }
  @Patch('profiles/me/skills/:kind/:skillId') updateSkill(@Me() me: Actor, @Param('kind') kind: string, @Param('skillId') skillId: string, @Body() skill: unknown) {
    return this.gw.tcp('profile', PROFILE.updateSkill, { kind, skillId, skill }, me);
  }
  @Delete('profiles/me/skills/:kind/:skillId') removeSkill(@Me() me: Actor, @Param('kind') kind: string, @Param('skillId') skillId: string) {
    return this.gw.tcp('profile', PROFILE.removeSkill, { kind, skillId }, me);
  }
  @Put('profiles/me/mentor') mentor(@Me() me: Actor, @Body() mentor: unknown) { return this.gw.tcp('profile', PROFILE.updateMentor, { mentor }, me); }

  /** Public profile page: composed from profile-service, knowledge-service and mentorship-service. */
  @Public() @Get('profiles/:userId')
  async profile(@Param('userId') userId: string) {
    const [profile, contributions, reviews, experiences] = await Promise.all([
      this.gw.tcp('profile', PROFILE.get, { userId }),
      this.gw.soft(this.gw.http('knowledge', 'GET', `/authors/${encodeURIComponent(userId)}/summary`), null),
      this.gw.soft(this.gw.tcp('mentorship', MENTORSHIP.mentorReviews, { mentorId: userId }), null),
      this.gw.soft(this.gw.http('knowledge', 'GET', '/experiences', { query: { authorId: userId, pageSize: 6 } }), { items: [] }),
    ]);
    const people = await this.gw.people((reviews as { items?: { fromId: string }[] } | null)?.items?.map(r => r.fromId) ?? []);
    return { profile, contributions, reviews, experiences: (experiences as { items: unknown[] }).items, people };
  }

  @Public() @Get('people')
  people(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.gw.tcp('profile', PROFILE.directory, q, me); }

  @Public() @Get('skills')
  skills(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.gw.tcp('profile', PROFILE.searchSkills, q, me); }

  @Public() @Get('skills/categories')
  categories() { return this.gw.tcp('profile', PROFILE.categories); }

  @Get('matches')
  matches(@Me() me: Actor) { return this.gw.tcp('profile', PROFILE.matches, {}, me); }

  @Public() @Get('mentors')
  mentors(@Query() q: Record<string, string>, @MaybeMe() me?: Actor) { return this.gw.tcp('profile', PROFILE.mentors, q, me); }
}
