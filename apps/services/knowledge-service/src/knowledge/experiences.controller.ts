import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor, OptionalActor } from '@skillbridge/service-kit';
import { KnowledgeService } from './knowledge.service.js';

@Controller('experiences')
export class ExperiencesController {
  constructor(private readonly k: KnowledgeService) {}

  @Get() list(@Query() q: Record<string, string>, @OptionalActor() a: Actor | null) { return this.k.listExperiences(q, a); }
  @Get('facets') facets() { return this.k.experienceFacets(); }
  @Get('saved') saved(@CurrentActor() a: Actor) { return this.k.savedExperiences(a); }
  @Get(':id') get(@Param('id') id: string, @OptionalActor() a: Actor | null) { return this.k.getExperience(id, a, true); }
  @Post() create(@CurrentActor() a: Actor, @Body() body: unknown) { return this.k.createExperience(a, body); }
  @Patch(':id') update(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: unknown) { return this.k.updateExperience(a, id, body); }
  @Delete(':id') remove(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.removeExperience(a, id); }
  @Post(':id/like') @HttpCode(200) like(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.toggleLike(a, id); }
  @Post(':id/save') @HttpCode(200) save(@CurrentActor() a: Actor, @Param('id') id: string) { return this.k.toggleSave(a, id); }
  @Get(':id/comments') comments(@Param('id') id: string) { return this.k.listResponses('experience', id); }
  @Post(':id/comments') comment(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: unknown) { return this.k.addResponse(a, 'experience', id, body); }
}
