import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminGuard, CsrfGuard } from '../auth/guards';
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
  @UseGuards(AdminGuard, CsrfGuard)
  adminUpdate(@Param('id') id: string, @Body() body: UpdateOrderDto) {
    return this.orders.adminUpdate(id, body);
  }
}
