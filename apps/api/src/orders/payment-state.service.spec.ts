import { BadRequestException } from '@nestjs/common';
import { PaymentStateService } from './payment-state.service';
import type { CatalogDao, OrderDao } from '../prisma/dao/data-access.dao';
import type { PrismaService } from '../prisma/prisma.service';

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    paymentStatus: 'pending',
    stockHeld: true,
    fulfillment: 'pending',
    items: [{ productId: 'p1', quantity: 2, name: 'Mini' }],
    ...overrides,
  };
}

describe('PaymentStateService.transition', () => {
  let findOrder: jest.Mock;
  let updateOrders: jest.Mock;
  let createPaymentEvent: jest.Mock;
  let updateProduct: jest.Mock;
  let reserveStock: jest.Mock;
  let service: PaymentStateService;

  beforeEach(() => {
    findOrder = jest.fn();
    updateOrders = jest.fn().mockResolvedValue({ count: 1 });
    createPaymentEvent = jest.fn().mockResolvedValue({ id: 'event-1' });
    updateProduct = jest.fn().mockResolvedValue({});
    reserveStock = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      $transaction: jest.fn(async (fn: (tx: object) => Promise<unknown>) => fn({})),
    };
    service = new PaymentStateService(
      prisma as unknown as PrismaService,
      { findOrder, updateOrders, createPaymentEvent } as unknown as OrderDao,
      { updateProduct, reserveStock } as unknown as CatalogDao,
    );
  });

  it('devuelve el stock cuando un pago pendiente pasa a fallido', async () => {
    findOrder.mockResolvedValueOnce(order()).mockResolvedValueOnce(order({ paymentStatus: 'failed', stockHeld: false }));

    const updated = await service.transition('order-1', 'failed', { provider: 'mock', type: 'mock:failed' });

    expect(updateProduct).toHaveBeenCalledWith(
      { where: { id: 'p1' }, data: { stock: { increment: 2 } } },
      expect.anything(),
    );
    expect(updated.paymentStatus).toBe('failed');
    expect(updated.stockHeld).toBe(false);
    expect(createPaymentEvent).toHaveBeenCalled();
  });

  it('no repite la reserva si el estado no cambia', async () => {
    findOrder.mockResolvedValue(order({ paymentStatus: 'paid' }));

    await service.transition('order-1', 'paid', { provider: 'admin', type: 'admin:paid' });

    expect(updateOrders).not.toHaveBeenCalled();
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('no mueve el stock si otro proceso ya cambió el estado', async () => {
    findOrder
      .mockResolvedValueOnce(order())
      .mockResolvedValueOnce(order({ paymentStatus: 'failed', stockHeld: false }));
    updateOrders.mockResolvedValue({ count: 0 });

    const updated = await service.transition('order-1', 'failed', { provider: 'mock', type: 'mock:failed' });

    expect(updated.paymentStatus).toBe('failed');
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('rechaza una transición no permitida', async () => {
    findOrder.mockResolvedValue(order({ paymentStatus: 'paid' }));

    await expect(service.transition('order-1', 'pending', { provider: 'admin', type: 'admin:pending' }))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('vuelve a reservar stock al cobrar un pago que había fallado, si queda existencia', async () => {
    findOrder
      .mockResolvedValueOnce(order({ paymentStatus: 'failed', stockHeld: false }))
      .mockResolvedValueOnce(order({ paymentStatus: 'paid', stockHeld: true }));

    const updated = await service.transition('order-1', 'paid', { provider: 'admin', type: 'admin:paid' });

    expect(reserveStock).toHaveBeenCalledWith('p1', 2, expect.anything());
    expect(updated.stockHeld).toBe(true);
    expect(updated.paymentStatus).toBe('paid');
  });

  it('no cobra si al reintentar ya no hay stock', async () => {
    findOrder.mockResolvedValue(order({ paymentStatus: 'failed', stockHeld: false }));
    reserveStock.mockResolvedValue({ count: 0 });

    await expect(service.transition('order-1', 'paid', { provider: 'admin', type: 'admin:paid' }))
      .rejects.toBeInstanceOf(BadRequestException);
  });
});
