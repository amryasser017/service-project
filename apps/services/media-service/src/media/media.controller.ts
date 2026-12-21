import { Controller, Delete, Get, Headers, Param, Post, Req, Res, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { ActorGuard, LoggingInterceptor, ParseIdPipe, CurrentActor } from '@skillbridge/service-kit';
import type { Request, Response } from 'express';
import { MediaService } from './media.service.js';

@Controller('media')
@UseInterceptors(LoggingInterceptor)
export class MediaController {
  constructor(private readonly media: MediaService) {}

  /** Raw upload: the body IS the file. Name and type travel in headers. */
  @Post()
  @UseGuards(ActorGuard)
  upload(@CurrentActor() actor: Actor, @Req() req: Request, @Headers('content-type') type: string, @Headers('x-file-name') name: string, @Headers('content-length') length: string) {
    return this.media.store(actor, req, type, name, Number(length));
  }

  @Get(':id/meta')
  meta(@Param('id', ParseIdPipe) id: string) { return this.media.meta(id); }

  @Get(':id')
  stream(@Param('id', ParseIdPipe) id: string, @Headers('range') range: string | undefined, @Res() res: Response) { return this.media.stream(id, range, res); }

  @Delete(':id')
  @UseGuards(ActorGuard)
  remove(@CurrentActor() actor: Actor, @Param('id', ParseIdPipe) id: string) { return this.media.remove(actor, id); }
}
