import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor } from '@skillbridge/service-kit';
import { AiService } from './ai.service.js';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('status') status() { return this.ai.status(); }
  @Post('experience-assist') @HttpCode(200) experience(@CurrentActor() a: Actor, @Body() b: unknown) { return this.ai.experienceAssist(a, b); }
  @Post('problem-assist') @HttpCode(200) problem(@CurrentActor() a: Actor, @Body() b: unknown) { return this.ai.problemAssist(a, b); }
  @Post('learning-path') @HttpCode(200) learning(@CurrentActor() a: Actor, @Body() b: unknown) { return this.ai.learningPath(a, b); }
  @Post('match-explain') @HttpCode(200) match(@CurrentActor() a: Actor, @Body() b: unknown) { return this.ai.matchExplain(a, b); }
}
