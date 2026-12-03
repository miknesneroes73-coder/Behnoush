import { Module } from '@nestjs/common';
import { PaymentStateService } from './payment-state.service';

@Module({
  providers: [PaymentStateService],
  exports: [PaymentStateService],
})
export class CommerceModule {}
