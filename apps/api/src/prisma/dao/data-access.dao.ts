import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';

type Transaction = Prisma.TransactionClient;

/** DAO de acceso a cuentas administrativas y sesiones. */
@Injectable()
export class AdminDao {
  constructor(private readonly prisma: PrismaService) {}

  findAdminByEmail(email: string) {
    return this.prisma.adminUser.findUnique({ where: { email } });
  }

  createSession(data: Prisma.AdminSessionCreateArgs['data']) {
    return this.prisma.adminSession.create({ data });
  }

  findSessionByToken(tokenHash: string) {
    return this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  deleteSession(id: string) {
    return this.prisma.adminSession.delete({ where: { id } });
  }
}

/** DAO de productos, categorías y sus traducciones. */
@Injectable()
export class CatalogDao {
  constructor(private readonly prisma: PrismaService) {}

  findProducts<T extends Prisma.ProductFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>[]> {
    return (tx?.product ?? this.prisma.product).findMany(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>[]>;
  }

  findFirstProduct<T extends Prisma.ProductFindFirstArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null> {
    return (tx?.product ?? this.prisma.product).findFirst(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null>;
  }

  findProduct<T extends Prisma.ProductFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null> {
    return (tx?.product ?? this.prisma.product).findUnique(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null>;
  }

  createProduct<T extends Prisma.ProductCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).create(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  updateProduct<T extends Prisma.ProductUpdateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).update(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  deleteProduct<T extends Prisma.ProductDeleteArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).delete(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  countProducts(args?: Prisma.ProductCountArgs, tx?: Transaction) {
    return (tx?.product ?? this.prisma.product).count(args);
  }

  findCategories<T extends Prisma.CategoryFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>[]> {
    return (tx?.category ?? this.prisma.category).findMany(args) as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>[]>;
  }

  findCategory<T extends Prisma.CategoryFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T> | null> {
    return (tx?.category ?? this.prisma.category).findUnique(args) as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T> | null>;
  }

  createCategory<T extends Prisma.CategoryCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>> {
    return (tx?.category ?? this.prisma.category).create(args) as unknown as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>>;
  }

  deleteCategory<T extends Prisma.CategoryDeleteArgs>(args: T, tx?: Transaction) {
    return (tx?.category ?? this.prisma.category).delete(args);
  }

  countCategories(tx?: Transaction) {
    return (tx?.category ?? this.prisma.category).count();
  }

  upsertProductTranslation<T extends Prisma.ProductTranslationUpsertArgs>(args: T, tx?: Transaction) {
    return (tx?.productTranslation ?? this.prisma.productTranslation).upsert(args);
  }
}

/** DAO de textos traducibles y contenido configurable del sitio. */
@Injectable()
export class SiteContentDao {
  constructor(private readonly prisma: PrismaService) {}

  findContents<T extends Prisma.SiteContentFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T>[]> {
    return (tx?.siteContent ?? this.prisma.siteContent).findMany(args) as Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T>[]>;
  }

  findContent<T extends Prisma.SiteContentFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T> | null> {
    return (tx?.siteContent ?? this.prisma.siteContent).findUnique(args) as Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T> | null>;
  }

  upsertContent<T extends Prisma.SiteContentUpsertArgs>(args: T, tx?: Transaction) {
    return (tx?.siteContent ?? this.prisma.siteContent).upsert(args);
  }

  async upsertMany(entries: Array<[string, string]>, locale: string) {
    await this.prisma.$transaction(
      entries.map(([key, value]) =>
        this.prisma.siteContent.upsert({
          where: { key_locale: { key, locale } },
          create: { key, locale, value: value.slice(0, 8000) },
          update: { value: value.slice(0, 8000) },
        }),
      ),
    );
  }
}

/** DAO de pedidos, numeración y eventos de pago. */
@Injectable()
export class OrderDao {
  constructor(private readonly prisma: PrismaService) {}

  createOrder<T extends Prisma.OrderCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>> {
    return (tx?.order ?? this.prisma.order).create(args) as unknown as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>>;
  }

  findOrder<T extends Prisma.OrderFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null> {
    return (tx?.order ?? this.prisma.order).findUnique(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null>;
  }

  findFirstOrder<T extends Prisma.OrderFindFirstArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null> {
    return (tx?.order ?? this.prisma.order).findFirst(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null>;
  }

  findOrders<T extends Prisma.OrderFindManyArgs>(args: T): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>[]> {
    return this.prisma.order.findMany(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>[]>;
  }

  updateOrder<T extends Prisma.OrderUpdateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>> {
    return (tx?.order ?? this.prisma.order).update(args) as unknown as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>>;
  }

  nextOrderCounter(tx: Transaction) {
    return tx.counter.upsert({
      where: { id: 'order' },
      create: { id: 'order', value: 1001 },
      update: { value: { increment: 1 } },
    });
  }

  createPaymentEvent(args: Prisma.PaymentEventCreateArgs, tx?: Transaction) {
    return (tx?.paymentEvent ?? this.prisma.paymentEvent).create(args);
  }
}

/** DAO de mensajes enviados desde el formulario de contacto. */
@Injectable()
export class ContactMessageDao {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ContactMessageCreateArgs['data']) {
    return this.prisma.contactMessage.create({ data });
  }

  findMany(args: Prisma.ContactMessageFindManyArgs) {
    return this.prisma.contactMessage.findMany(args);
  }

  update(args: Prisma.ContactMessageUpdateArgs) {
    return this.prisma.contactMessage.update(args);
  }
}
