import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor, OptionalActor } from '@skillbridge/service-kit';
import { KnowledgeService } from './knowledge.service.js';

@Controller()
export class ProblemsController {
  constructor(private readonly k: KnowledgeService) {}

  @Get('problems') list(@Query() q: Record<string, string>, @OptionalActor() a: Actor | null) { return this.k.listProblems(q, a); }
  @Get('problems/:id') get(@Param('id') id: string, @OptionalActor() a: Actor | null) { return this.k.getProblem(id, a, true); }
  @Post('problems') create(@CurrentActor() a: Actor, @Body() body: unknown) { return this.k.createProblem(a, body); }
  @Patch('problems/:id') update(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: unknown) { return this.k.updateProblem(a, id, body); }
  @Delete('problems/:id') remove(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.removeProblem(a, id); }
  @Post('problems/:id/follow') @HttpCode(200) follow(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.toggleFollow(a, id); }
  @Get('problems/:id/related') related(@Param('id') id: string) { return this.k.relatedExperiences(id); }
  @Get('problems/:id/responses') responses(@Param('id') id: string) { return this.k.listResponses('problem', id); }
  @Post('problems/:id/responses') respond(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: unknown) { return this.k.addResponse(a, 'problem', id, body); }
  @Post('problems/:id/accept') @HttpCode(200) accept(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: { responseId?: string }) { return this.k.acceptSolution(a, id, String(body?.responseId ?? '')); }
  @Post('responses/:id/helpful') @HttpCode(200) helpful(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.toggleHelpful(a, id); }
  @Delete('responses/:id') removeResponse(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.removeResponse(a, id); }
  @Get('search/related') searchRelated(@Query('text') text: string) { return this.k.searchRelated(text ?? ''); }
  @Get('authors/:id/summary') authorSummary(@Param('id') id: string) { return this.k.authorSummary(id); }
}
