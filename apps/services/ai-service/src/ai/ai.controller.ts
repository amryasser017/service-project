import { Body, Controller, Get, HttpCode, Post, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ZodValidationPipe, CurrentActor } from '@skillbridge/service-kit';
import { AiService } from './ai.service.js';
import { ExperienceAssistDto } from './dto/experience-assist.dto.js';
import { LearningPathDto } from './dto/learning-path.dto.js';
import { MatchExplainDto } from './dto/match-explain.dto.js';
import { ProblemAssistDto } from './dto/problem-assist.dto.js';

@Controller('ai')
@UseInterceptors(LoggingInterceptor)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('status') status() { return this.ai.status(); }
  @Post('experience-assist') @HttpCode(200) @UseGuards(ActorGuard) experience(@CurrentActor() a: Actor, @Body(new ZodValidationPipe(ExperienceAssistDto)) b: ExperienceAssistDto) { return this.ai.experienceAssist(a, b); }
  @Post('problem-assist') @HttpCode(200) @UseGuards(ActorGuard) problem(@CurrentActor() a: Actor, @Body(new ZodValidationPipe(ProblemAssistDto)) b: ProblemAssistDto) { return this.ai.problemAssist(a, b); }
  @Post('learning-path') @HttpCode(200) @UseGuards(ActorGuard) learning(@CurrentActor() a: Actor, @Body(new ZodValidationPipe(LearningPathDto)) b: LearningPathDto) { return this.ai.learningPath(a, b); }
  @Post('match-explain') @HttpCode(200) @UseGuards(ActorGuard) match(@CurrentActor() a: Actor, @Body(new ZodValidationPipe(MatchExplainDto)) b: MatchExplainDto) { return this.ai.matchExplain(a, b); }
}
