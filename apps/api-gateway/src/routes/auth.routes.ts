import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { PROFILE, type Actor } from '@skillbridge/contracts';
import { Me, Public } from '../core/auth.js';
import { GatewayService } from '../core/gateway.service.js';

@Controller('auth')
export class AuthRoutes {
  constructor(private readonly gw: GatewayService) {}

  @Public() @Post('register')
  register(@Body() body: unknown) { return this.gw.http('auth', 'POST', '/auth/register', { body }); }

  @Public() @Post('login') @HttpCode(200)
  login(@Body() body: unknown) { return this.gw.http('auth', 'POST', '/auth/login', { body }); }

  /** Composition: account (auth) + profile (TCP) + balance (gRPC) in one response. */
  @Get('me')
  async me(@Me() me: Actor) {
    const [account, profile, wallet] = await Promise.all([
      this.gw.http('auth', 'GET', '/auth/me', { actor: me }),
      this.gw.soft(this.gw.tcp('profile', PROFILE.me, {}, me), null),
      this.gw.soft(this.gw.balance(me.id), null),
    ]);
    return { account, profile, wallet };
  }

  @Patch('me')
  update(@Me() me: Actor, @Body() body: unknown) { return this.gw.http('auth', 'PATCH', '/auth/me', { body, actor: me }); }

  @Post('me/password') @HttpCode(200)
  password(@Me() me: Actor, @Body() body: unknown) { return this.gw.http('auth', 'POST', '/auth/me/password', { body, actor: me }); }
}
