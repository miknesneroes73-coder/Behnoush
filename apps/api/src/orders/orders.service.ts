import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes, randomInt } from 'node:crypto';
import { calculateTotals } from '../domain/money';
import { pickLocale } from '../domain/slug';
import { defaultLocale } from '../content/content-fields';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogDao, OrderDao, SiteContentDao } from '../prisma/dao/data-access.dao';
import type { CreateOrderDto, UpdateOrderDto } from './dto';
import { PaymentStateService } from './payment-state.service';

/** Referencia de 12 dígitos. No depende solo del contador, así no se repite si la base se vacía. */
export function uniqueProviderRef(now = new Date()): string {
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  return `${stamp}${String(randomInt(0, 1_000_000)).padStart(6, '0')}`;
}

/**
 * Creación y consulta de pedidos.
 * Precio, stock y número de pedido se resuelven dentro de una transacción.
 */
@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogDao: CatalogDao,
    private readonly orderDao: OrderDao,
    private readonly contentDao: SiteContentDao,
    private readonly payments: PaymentStateService,
  ) {}

  /**
   * Crea el pedido con el precio vigente, reserva stock y asigna el siguiente número.
   * Rechaza productos inexistentes, sin precio, agotados o con cantidad superior a 20.
   */
  async create(dto: CreateOrderDto, locale = defaultLocale()) {
    await this.releaseExpiredReservations();
    const merged = new Map<string, number>();
    for (const item of dto.items) merged.set(item.slug, (merged.get(item.slug) ?? 0) + item.quantity);

    return this.prisma.$transaction(async (tx) => {
      const products = await this.catalogDao.findProducts({
        where: { slug: { in: [...merged.keys()] }, active: true },
        include: { translations: true },
      }, tx);
      const bySlug = new Map(products.map((product) => [product.slug, product]));
      const lines: Array<{
        productId: string;
        name: string;
        unitPriceCents: number;
        quantity: number;
      }> = [];

      for (const [slug, quantity] of merged) {
        const product = bySlug.get(slug);
        const fallbackName = product ? (pickLocale(product.translations, locale)?.name ?? slug) : slug;
        if (!product) throw new BadRequestException(`«${slug}» ya no está disponible`);
        if (quantity > 20) throw new BadRequestException('Cantidad no válida');
        if (product.priceCents < 1) {
          throw new BadRequestException(`«${fallbackName}» todavía no tiene precio`);
        }
        if (product.stock < quantity) {
          throw new BadRequestException(
            product.stock < 1
              ? `«${fallbackName}» está agotado`
              : `Solo quedan ${product.stock} de «${fallbackName}»`,
          );
        }
        lines.push({
          productId: product.id,
          name: fallbackName,
          unitPriceCents: product.priceCents,
          quantity,
        });
      }

      const totals = calculateTotals(lines);
      let shippingCents = 0;
      if (dto.delivery === 'shipping') {
        const row = await this.contentDao.findContent({
          where: { key_locale: { key: 'shipping_cents', locale: 'es' } },
        }, tx);
        const parsed = Number(row?.value ?? '0');
        shippingCents = Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
      }
      await this.orderDao.nextOrderCounter(tx);
      const providerOrder = uniqueProviderRef();
      const number = `BH-${new Date().getFullYear()}-${providerOrder}`;

      const order = await this.orderDao.createOrder({
        data: {
          number,
          publicToken: randomBytes(24).toString('hex'),
          email: dto.email.trim().toLowerCase(),
          customerName: dto.customerName.trim(),
          phone: dto.phone?.trim() ?? '',
          addressLine: dto.addressLine.trim(),
          city: dto.city.trim(),
          postalCode: dto.postalCode.trim(),
          notes: dto.notes?.trim() ?? '',
          paymentMethod: dto.paymentMethod,
          paymentStatus: 'pending',
          fulfillment: 'pending',
          subtotalCents: totals.subtotalCents,
          shippingCents,
          totalCents: totals.totalCents + shippingCents,
          provider: 'pending',
          providerMode: 'mock',
          providerRef: providerOrder,
          stockHeld: true,
          items: { create: lines },
        },
        include: { items: true },
      }, tx);

      for (const line of lines) {
        const reserved = await this.catalogDao.reserveStock(line.productId, line.quantity, tx);
        if (reserved.count !== 1) {
          throw new BadRequestException(`No hay stock suficiente para «${line.name}»`);
        }
      }
      return order;
    });
  }

  /**
   * Cancela reservas pendientes demasiado viejas y devuelve el stock.
   * Transferencia: 48 horas. Tarjeta y Bizum: 30 minutos.
   */
  async releaseExpiredReservations(now = Date.now()): Promise<number> {
    const orders = await this.orderDao.findOrders({
      where: { paymentStatus: 'pending', stockHeld: true },
      include: { items: true },
    });
    let released = 0;
    for (const order of orders) {
      const ttl = order.paymentMethod === 'transfer' ? 48 * 60 * 60 * 1000 : 30 * 60 * 1000;
      if (order.createdAt.getTime() > now - ttl) continue;
      await this.payments.transition(order.id, 'cancelled', { provider: 'system', type: 'reservation-expired' });
      released += 1;
    }
    return released;
  }

  /** Pedidos cuya dirección coincide con la cuenta de cliente. */
  async forCustomer(email: string) {
    const orders = await this.orderDao.findOrders({
      where: { email: email.toLowerCase() },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
    return orders.map((order) => this.toPublic(order));
  }

  /** Consulta pública de un pedido por su token opaco. */
  async byToken(token: string) {
    const order = await this.orderDao.findOrder({
      where: { publicToken: token },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('No encontramos ese pedido');
    return this.toPublic(order);
  }

  /** Pedidos del panel, del más reciente al más antiguo. */
  async adminList() {
    const orders = await this.orderDao.findOrders({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
    return orders.map((order) => this.toAdmin(order));
  }

  /** Detalle de pedido para administración, con el historial de eventos de pago. */
  async adminOne(id: string) {
    const order = await this.orderDao.findOrder({
      where: { id },
      include: { items: true, events: { orderBy: { createdAt: 'asc' } } },
    });
    if (!order) throw new NotFoundException('No encontramos ese pedido');
    return {
      ...this.toAdmin(order),
      notes: order.notes,
      provider: order.provider,
      providerMode: order.providerMode,
      providerRef: order.providerRef,
      events: order.events.map((event) => ({
        id: event.id,
        provider: event.provider,
        type: event.type,
        payload: event.payload,
        createdAt: event.createdAt.toISOString(),
      })),
    };
  }

  /** Cambia el estado de pago, pasando por las reglas de stock, o el estado de preparación. */
  async adminUpdate(id: string, dto: UpdateOrderDto) {
    const order = await this.orderDao.findOrder({ where: { id } });
    if (!order) throw new NotFoundException('No encontramos ese pedido');
    if (dto.paymentStatus) {
      await this.payments.transition(id, dto.paymentStatus, {
        provider: 'admin',
        type: `admin:${dto.paymentStatus}`,
      });
    }
    if (dto.fulfillment) {
      await this.orderDao.updateOrder({ where: { id }, data: { fulfillment: dto.fulfillment } });
    }
    return this.adminOne(id);
  }

  /** Vista del pedido que puede ver el cliente: sin notas internas ni referencia de pasarela. */
  toPublic(order: {
    number: string;
    publicToken: string;
    email: string;
    customerName: string;
    phone: string;
    addressLine: string;
    city: string;
    postalCode: string;
    paymentMethod: string;
    paymentStatus: string;
    fulfillment: string;
    subtotalCents: number;
    shippingCents?: number;
    totalCents: number;
    provider: string;
    providerMode: string;
    createdAt: Date;
    items: Array<{ name: string; unitPriceCents: number; quantity: number }>;
  }) {
    return {
      number: order.number,
      publicToken: order.publicToken,
      email: order.email,
      customerName: order.customerName,
      phone: order.phone,
      addressLine: order.addressLine,
      city: order.city,
      postalCode: order.postalCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfillment: order.fulfillment,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents ?? 0,
      totalCents: order.totalCents,
      provider: order.provider,
      providerMode: order.providerMode,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        name: item.name,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
        lineCents: item.unitPriceCents * item.quantity,
      })),
    };
  }

  private toAdmin(order: {
    id: string;
    number: string;
    email: string;
    customerName: string;
    phone: string;
    addressLine: string;
    city: string;
    postalCode: string;
    paymentMethod: string;
    paymentStatus: string;
    fulfillment: string;
    subtotalCents: number;
    shippingCents?: number;
    totalCents: number;
    providerMode: string;
    createdAt: Date;
    items: Array<{ id: string; name: string; unitPriceCents: number; quantity: number }>;
  }) {
    return {
      id: order.id,
      number: order.number,
      email: order.email,
      customerName: order.customerName,
      phone: order.phone,
      addressLine: order.addressLine,
      city: order.city,
      postalCode: order.postalCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfillment: order.fulfillment,
      subtotalCents: order.subtotalCents,
      shippingCents: order.shippingCents ?? 0,
      totalCents: order.totalCents,
      providerMode: order.providerMode,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        name: item.name,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
        lineCents: item.unitPriceCents * item.quantity,
      })),
    };
  }
}
