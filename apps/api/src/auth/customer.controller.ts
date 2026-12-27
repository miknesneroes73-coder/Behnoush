import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { CustomerAuthService } from './customer-auth.service';
import { LoginDto, RegisterCustomerDto } from './dto';
import { CsrfGuard, CustomerGuard, type CustomerRequest } from './guards';

const loginLimit = Number(process.env.LOGIN_THROTTLE_LIMIT || 5);
const loginTtl = Number(process.env.LOGIN_THROTTLE_TTL_MS || 600000);

/** Registro y sesión de la clientela. No da acceso al panel. */
@Controller('account')
export class CustomerController {
  constructor(private readonly customers: CustomerAuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: loginLimit, ttl: loginTtl } })
  register(@Body() body: RegisterCustomerDto, @Req() req: CustomerRequest, @Res({ passthrough: true }) res: Response) {
    return this.customers.register(body.name, body.email, body.password, res, req);
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: loginLimit, ttl: loginTtl } })
  login(@Body() body: LoginDto, @Req() req: CustomerRequest, @Res({ passthrough: true }) res: Response) {
    return this.customers.login(body.email, body.password, res, req);
  }

  @Post('logout')
  @UseGuards(CustomerGuard, CsrfGuard)
  logout(@Req() req: CustomerRequest, @Res({ passthrough: true }) res: Response) {
    return this.customers.logout(req.customer?.sessionId, res);
  }

  @Get('me')
  @UseGuards(CustomerGuard)
  me(@Req() req: CustomerRequest) {
    return { email: req.customer!.email, name: req.customer!.name, csrfToken: req.customer!.csrfToken };
  }
}
