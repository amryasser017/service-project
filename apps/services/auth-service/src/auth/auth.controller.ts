import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { CurrentActor, requireAdmin } from '@skillbridge/service-kit';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() body: unknown) { return this.auth.register(body); }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: unknown) { return this.auth.login(body); }

  @Get('me')
  me(@CurrentActor() actor: Actor) { return this.auth.getAccount(actor.id); }

  @Patch('me')
  updateMe(@CurrentActor() actor: Actor, @Body() body: unknown) { return this.auth.updateName(actor.id, body); }

  @Post('me/password')
  @HttpCode(200)
  changePassword(@CurrentActor() actor: Actor, @Body() body: unknown) { return this.auth.changePassword(actor.id, body); }

  // ---- Administration ----
  @Get('accounts')
  list(@CurrentActor() actor: Actor, @Query() q: Record<string, string>) { requireAdmin(actor); return this.auth.list(q); }

  @Patch('accounts/:id')
  update(@CurrentActor() actor: Actor, @Param('id') id: string, @Body() body: unknown) {
    requireAdmin(actor);
    return this.auth.adminUpdate(actor.id, id, body);
  }

  @Get('stats')
  stats() { return this.auth.stats(); }
}
