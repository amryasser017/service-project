import { Controller, Delete, Get, Headers, Param, Post, Req, Res } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor } from '@skillbridge/service-kit';
import type { Request, Response } from 'express';
import { MediaService } from './media.service.js';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  /** Raw upload: the body IS the file. Name and type travel in headers. */
  @Post()
  upload(@CurrentActor() actor: Actor, @Req() req: Request, @Headers('content-type') type: string, @Headers('x-file-name') name: string, @Headers('content-length') length: string) {
    return this.media.store(actor, req, type, name, Number(length));
  }

  @Get(':id/meta')
  meta(@Param('id') id: string) { return this.media.meta(id); }

  @Get(':id')
  stream(@Param('id') id: string, @Headers('range') range: string | undefined, @Res() res: Response) { return this.media.stream(id, range, res); }

  @Delete(':id')
  remove(@CurrentActor() actor: Actor, @Param('id') id: string) { return this.media.remove(actor, id); }
}
