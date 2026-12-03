import { BadRequestException, Injectable } from '@nestjs/common';
import type { Order, OrderItem } from '@prisma/client';
import {
  assertPaymentTransition,
  reholdsStock,
  releasesStock,
  type PaymentStatus,
} from '../domain/payment-status';
import { PrismaService } from '../prisma/prisma.service';

type OrderWithItems = Order & { items: OrderItem[] };

@Injectable()
export class PaymentStateService {
  constructor(private readonly prisma: PrismaService) {}

  async transition(
    orderId: string,
    to: PaymentStatus,
    source: { provider: string; type: string; payload?: string },
  ): Promise<OrderWithItems> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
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
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      if (reholdsStock(order.paymentStatus, to)) {
        for (const item of order.items) {
          if (!item.productId) continue;
          const product = await tx.product.findUnique({ where: { id: item.productId } });
          if (!product || product.stock < item.quantity) {
            throw new BadRequestException(`No hay stock suficiente para cobrar «${item.name}»`);
          }
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      const stockHeld = releasesStock(order.paymentStatus, to)
        ? false
        : reholdsStock(order.paymentStatus, to)
          ? true
          : order.stockHeld;

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: to,
          stockHeld,
          fulfillment: to === 'cancelled' ? 'cancelled' : order.fulfillment,
        },
        include: { items: true },
      });
      await tx.paymentEvent.create({
        data: {
          orderId: order.id,
          provider: source.provider,
          type: source.type,
          payload: (source.payload ?? '').slice(0, 2000),
        },
      });
      return updated;
    });
  }
}
