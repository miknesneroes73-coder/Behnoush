import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PaymentsModule } from '../payments/payments.module';
import { CommerceModule } from './commerce.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

/** Alta y consulta de pedidos, con pagos y sesión de cliente. */
@Module({
  imports: [CommerceModule, PaymentsModule, AuthModule],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
