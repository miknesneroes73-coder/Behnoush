import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AdminGuard, CsrfGuard, CustomerGuard, Roles, RolesGuard, type CustomerRequest } from '../auth/guards';
import { PaymentsService } from '../payments/payments.service';
import { CreateOrderDto, UpdateOrderDto } from './dto';
import { OrdersService } from './orders.service';
import { PaymentStateService } from './payment-state.service';

/** Alta pública de pedidos y consulta o actualización reservada a administración. */
@Controller()
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly payments: PaymentsService,
    private readonly state: PaymentStateService,
  ) {}

  @Post('orders')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  async create(@Body() body: CreateOrderDto) {
    const created = await this.orders.create(body);
    try {
      const payment = await this.payments.begin(created.id);
      const order = await this.orders.byToken(created.publicToken);
      return { order, payment };
    } catch (error) {
      await this.state.transition(created.id, 'failed', { provider: 'system', type: 'start-failed' }).catch(() => undefined);
      throw error;
    }
  }

  @Get('orders/token/:token')
  byToken(@Param('token') token: string) {
    return this.orders.byToken(token);
  }

  @Get('account/orders')
  @UseGuards(CustomerGuard)
  mine(@Req() req: CustomerRequest) {
    return this.orders.forCustomer(req.customer!.email);
  }

  @Get('admin/orders')
  @UseGuards(AdminGuard)
  adminList() {
    return this.orders.adminList();
  }

  @Get('admin/orders/:id')
  @UseGuards(AdminGuard)
  adminOne(@Param('id') id: string) {
    return this.orders.adminOne(id);
  }

  @Patch('admin/orders/:id')
  @UseGuards(AdminGuard, RolesGuard, CsrfGuard)
  @Roles('ADMIN')
  adminUpdate(@Param('id') id: string, @Body() body: UpdateOrderDto) {
    return this.orders.adminUpdate(id, body);
  }
}
