import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor, requireAdmin } from '@skillbridge/service-kit';
import { KnowledgeService } from './knowledge.service.js';

@Controller()
export class ReportsController {
  constructor(private readonly k: KnowledgeService) {}

  @Post('reports') report(@CurrentActor() a: Actor, @Body() body: unknown) { return this.k.createReport(a, body); }
  @Get('reports') list(@CurrentActor() a: Actor, @Query('status') status?: string) { requireAdmin(a); return this.k.listReports(status); }
  @Patch('reports/:id') resolve(@CurrentActor() a: Actor, @Param('id') id: string, @Body() body: unknown) { requireAdmin(a); return this.k.resolveReport(a, id, body); }
  @Patch('moderation/:type/:id') moderate(@CurrentActor() a: Actor, @Param('type') type: string, @Param('id') id: string, @Body() body: { status?: string }) {
    requireAdmin(a);
    return this.k.setVisibility(type, id, body?.status === 'hidden' ? 'hidden' : 'published');
  }
  @Get('admin/content') content(@CurrentActor() a: Actor, @Query() q: Record<string, string>) { requireAdmin(a); return this.k.adminContent(q); }
  @Get('stats') stats() { return this.k.stats(); }
}
