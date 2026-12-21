import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ParseIdPipe, ZodValidationPipe, CurrentActor, OptionalActor } from '@skillbridge/service-kit';
import { KnowledgeService } from './knowledge.service.js';
import { CreateProblemDto } from './dto/create-problem.dto.js';
import { CreateResponseDto } from './dto/create-response.dto.js';

@Controller()
@UseInterceptors(LoggingInterceptor)
export class ProblemsController {
  constructor(private readonly k: KnowledgeService) {}

  @Get('problems') list(@Query() q: Record<string, string>, @OptionalActor() a: Actor | null) { return this.k.listProblems(q, a); }
  @Get('problems/:id') get(@Param('id', ParseIdPipe) id: string, @OptionalActor() a: Actor | null) { return this.k.getProblem(id, a, true); }
  @Post('problems') @UseGuards(ActorGuard) create(@CurrentActor() a: Actor, @Body(new ZodValidationPipe(CreateProblemDto)) body: CreateProblemDto) { return this.k.createProblem(a, body); }
  @Patch('problems/:id') update(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string, @Body() body: unknown) { return this.k.updateProblem(a, id, body); }
  @Delete('problems/:id') remove(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string) { return this.k.removeProblem(a, id); }
  @Post('problems/:id/follow') @HttpCode(200) follow(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string) { return this.k.toggleFollow(a, id); }
  @Get('problems/:id/related') related(@Param('id', ParseIdPipe) id: string) { return this.k.relatedExperiences(id); }
  @Get('problems/:id/responses') responses(@Param('id', ParseIdPipe) id: string) { return this.k.listResponses('problem', id); }
  @Post('problems/:id/responses') @UseGuards(ActorGuard) respond(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string, @Body(new ZodValidationPipe(CreateResponseDto)) body: CreateResponseDto) { return this.k.addResponse(a, 'problem', id, body); }
  @Post('problems/:id/accept') @HttpCode(200) accept(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string, @Body() body: { responseId?: string }) { return this.k.acceptSolution(a, id, String(body?.responseId ?? '')); }
  @Post('responses/:id/helpful') @HttpCode(200) helpful(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string) { return this.k.toggleHelpful(a, id); }
  @Delete('responses/:id') removeResponse(@CurrentActor() a: Actor, @Param('id', ParseIdPipe) id: string) { return this.k.removeResponse(a, id); }
  @Get('search/related') searchRelated(@Query('text') text: string) { return this.k.searchRelated(text ?? ''); }
  @Get('authors/:id/summary') authorSummary(@Param('id', ParseIdPipe) id: string) { return this.k.authorSummary(id); }
}
