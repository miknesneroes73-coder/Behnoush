import { BadRequestException } from '@nestjs/common';
import { OrdersService } from './orders.service';
import type { CatalogDao, OrderDao, SiteContentDao } from '../prisma/dao/data-access.dao';
import type { PrismaService } from '../prisma/prisma.service';
import type { PaymentStateService } from './payment-state.service';
import type { CreateOrderDto } from './dto';

function dto(overrides: Partial<CreateOrderDto> = {}): CreateOrderDto {
  return {
    items: [{ slug: 'mini', quantity: 2 }],
    email: 'Cliente@Example.com',
    customerName: 'Ana Pérez',
    addressLine: 'Calle del Cacao 12',
    city: 'Santa Cruz de Tenerife',
    postalCode: '38001',
    paymentMethod: 'transfer',
    ...overrides,
  };
}

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    slug: 'mini',
    priceCents: 850,
    stock: 10,
    translations: [{ locale: 'es', name: 'Mini' }],
    ...overrides,
  };
}

describe('OrdersService.create', () => {
  let findProducts: jest.Mock;
  let reserveStock: jest.Mock;
  let findOrders: jest.Mock;
  let findContent: jest.Mock;
  let nextOrderCounter: jest.Mock;
  let createOrder: jest.Mock;
  let service: OrdersService;

  beforeEach(() => {
    findProducts = jest.fn().mockResolvedValue([product()]);
    reserveStock = jest.fn().mockResolvedValue({ count: 1 });
    findOrders = jest.fn().mockResolvedValue([]);
    findContent = jest.fn().mockResolvedValue(null);
    nextOrderCounter = jest.fn().mockResolvedValue({ value: 1001 });
    createOrder = jest.fn().mockImplementation(async (args) => ({
      id: 'order-1',
      ...args.data,
      items: args.data.items.create,
      createdAt: new Date('2026-12-10T00:00:00.000Z'),
    }));
    const prisma = {
      $transaction: jest.fn(async (fn: (tx: object) => Promise<unknown>) => fn({})),
    };
    service = new OrdersService(
      prisma as unknown as PrismaService,
      { findProducts, reserveStock } as unknown as CatalogDao,
      { nextOrderCounter, createOrder, findOrders } as unknown as OrderDao,
      { findContent } as unknown as SiteContentDao,
      {} as PaymentStateService,
    );
  });

  it('cobra el precio de la base, normaliza el correo y reserva el stock', async () => {
    const order = await service.create(dto());

    expect(order.totalCents).toBe(1700);
    expect(order.subtotalCents).toBe(1700);
    expect(order.shippingCents).toBe(0);
    expect(order.email).toBe('cliente@example.com');
    expect(order.number).toMatch(new RegExp(`^BH-${new Date().getFullYear()}-\\d{12}$`));
    expect(order.providerRef).toMatch(/^\d{12}$/);
    expect(order.paymentStatus).toBe('pending');
    expect(reserveStock).toHaveBeenCalledWith('p1', 2, expect.anything());
  });

  it('suma el coste de envío guardado en el contenido del sitio', async () => {
    findContent.mockResolvedValue({ value: '450' });

    const order = await service.create(dto({ delivery: 'shipping' }));

    expect(order.shippingCents).toBe(450);
    expect(order.totalCents).toBe(2150);
  });

  it('rechaza un producto sin precio, agotado o inexistente antes de crear el pedido', async () => {
    findProducts.mockResolvedValue([product({ priceCents: 0 })]);
    await expect(service.create(dto())).rejects.toBeInstanceOf(BadRequestException);

    findProducts.mockResolvedValue([product({ stock: 1 })]);
    await expect(service.create(dto())).rejects.toBeInstanceOf(BadRequestException);

    findProducts.mockResolvedValue([]);
    await expect(service.create(dto())).rejects.toBeInstanceOf(BadRequestException);

    expect(createOrder).not.toHaveBeenCalled();
    expect(reserveStock).not.toHaveBeenCalled();
  });

  it('rechaza una cantidad por encima del límite del servicio', async () => {
    await expect(service.create(dto({ items: [{ slug: 'mini', quantity: 21 }] }))).rejects.toBeInstanceOf(BadRequestException);
    expect(createOrder).not.toHaveBeenCalled();
  });
});
