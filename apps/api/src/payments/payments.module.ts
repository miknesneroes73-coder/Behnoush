import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module';
import { CommerceModule } from '../orders/commerce.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

/** Inicio y confirmación de pagos. */
@Module({
  imports: [ContentModule, CommerceModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
