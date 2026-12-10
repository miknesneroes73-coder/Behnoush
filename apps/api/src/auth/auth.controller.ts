import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { LoginDto } from './dto';
import { AuthService } from './auth.service';
import { AdminGuard, CsrfGuard, type AdminRequest } from './guards';

const loginLimit = Number(process.env.LOGIN_THROTTLE_LIMIT || 5);
const loginTtl = Number(process.env.LOGIN_THROTTLE_TTL_MS || 600000);

/** Entrada, salida y comprobación de la sesión de administración. El login está limitado por ritmo. */
@Controller('admin')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: loginLimit, ttl: loginTtl } })
  login(@Body() body: LoginDto, @Req() req: AdminRequest, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(body.email, body.password, res, req);
  }

  @Post('logout')
  @UseGuards(AdminGuard, CsrfGuard)
  logout(@Req() req: AdminRequest, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req.admin?.sessionId, res);
  }

  @Get('me')
  @UseGuards(AdminGuard)
  me(@Req() req: AdminRequest) {
    return { email: req.admin!.email, role: req.admin!.role, csrfToken: req.admin!.csrfToken };
  }
}
