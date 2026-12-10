import { BadRequestException, Injectable } from '@nestjs/common';
import type { Order, OrderItem } from '@prisma/client';
import {
  assertPaymentTransition,
  reholdsStock,
  releasesStock,
  type PaymentStatus,
} from '../domain/payment-status';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogDao, OrderDao } from '../prisma/dao/data-access.dao';

type OrderWithItems = Order & { items: OrderItem[] };

/**
 * Aplica una transición de pago y ajusta el stock reservado.
 * Devolver stock o volver a reservarlo ocurre en la misma transacción que el cambio de estado.
 */
@Injectable()
export class PaymentStateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orderDao: OrderDao,
    private readonly catalogDao: CatalogDao,
  ) {}

  /**
   * Pasa el pedido a `to` si la transición está permitida.
   * Un fallo, cancelación o reembolso libera stock; cobrar un pago fallido lo vuelve a reservar.
   */
  async transition(
    orderId: string,
    to: PaymentStatus,
    source: { provider: string; type: string; payload?: string },
  ): Promise<OrderWithItems> {
    return this.prisma.$transaction(async (tx) => {
      const order = await this.orderDao.findOrder({ where: { id: orderId }, include: { items: true } }, tx);
      if (!order) throw new BadRequestException('El pedido no existe');
      try {
        assertPaymentTransition(order.paymentStatus, to);
      } catch (error) {
        throw new BadRequestException(error instanceof Error ? error.message : 'Transición no válida');
      }
      if (order.paymentStatus === to) return order;

      if (releasesStock(order.paymentStatus, to) && order.stockHeld) {
        for (const item of order.items) {
          if (!item.productId) continue;
          await this.catalogDao.updateProduct({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          }, tx);
        }
      }

      if (reholdsStock(order.paymentStatus, to)) {
        for (const item of order.items) {
          if (!item.productId) continue;
          const product = await this.catalogDao.findProduct({ where: { id: item.productId } }, tx);
          if (!product || product.stock < item.quantity) {
            throw new BadRequestException(`No hay stock suficiente para cobrar «${item.name}»`);
          }
          await this.catalogDao.updateProduct({
            where: { id: product.id },
            data: { stock: { decrement: item.quantity } },
          }, tx);
        }
      }

      const stockHeld = releasesStock(order.paymentStatus, to)
        ? false
        : reholdsStock(order.paymentStatus, to)
          ? true
          : order.stockHeld;

      const updated = await this.orderDao.updateOrder({
        where: { id: order.id },
        data: {
          paymentStatus: to,
          stockHeld,
          fulfillment: to === 'cancelled' ? 'cancelled' : order.fulfillment,
        },
        include: { items: true },
      }, tx);
      await this.orderDao.createPaymentEvent({
        data: {
          orderId: order.id,
          provider: source.provider,
          type: source.type,
          payload: (source.payload ?? '').slice(0, 2000),
        },
      }, tx);
      return updated;
    });
  }
}
