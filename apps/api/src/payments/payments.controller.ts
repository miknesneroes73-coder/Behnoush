import { Body, Controller, Get, Headers, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { RawBodyRequest } from '@nestjs/common';
import { IsIn, IsString, MinLength } from 'class-validator';
import type { Request } from 'express';
import { PaymentsService } from './payments.service';

class MockCompleteDto {
  @IsString()
  @MinLength(16)
  publicToken!: string;

  @IsIn(['paid', 'failed'])
  outcome!: 'paid' | 'failed';
}

class StripeConfirmDto {
  @IsString()
  @MinLength(16)
  publicToken!: string;
}

/** Métodos de pago, simulación y avisos de Stripe y Redsys. */
@Controller('payments')
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('methods')
  methods() {
    return this.payments.methods();
  }

  @Post('mock/complete')
  mock(@Body() body: MockCompleteDto) {
    return this.payments.completeMock(body.publicToken, body.outcome);
  }

  @Post('stripe/webhook')
  stripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ) {
    return this.payments.stripeWebhook(req.rawBody, signature);
  }

  @Post('stripe/confirm')
  stripeConfirm(@Body() body: StripeConfirmDto) {
    return this.payments.confirmStripe(body.publicToken);
  }

  @Post('redsys/notify')
  redsys(@Body() body: Record<string, string>) {
    return this.payments.redsysNotification(body ?? {});
  }
}
