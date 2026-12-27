import { Module } from '@nestjs/common';
import { PaymentStateService } from './payment-state.service';

/** Transiciones de pago y ajuste de stock, compartidas por pedidos y pasarelas. */
@Module({
  providers: [PaymentStateService],
  exports: [PaymentStateService],
})
export class CommerceModule {}
