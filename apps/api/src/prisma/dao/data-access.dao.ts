import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';

type Transaction = Prisma.TransactionClient;

/**
 * DAO de cuentas administrativas y sesiones.
 * La contraseña no se comprueba aquí: solo se lee y se escribe la fila.
 */
@Injectable()
export class AdminDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Busca la cuenta por correo ya normalizado. */
  findAdminByEmail(email: string) {
    return this.prisma.adminUser.findUnique({ where: { email } });
  }

  /** Persiste una sesión nueva (huella del token, CSRF y caducidad). */
  createSession(data: Prisma.AdminSessionCreateArgs['data']) {
    return this.prisma.adminSession.create({ data });
  }

  /** Recupera la sesión y su usuario a partir de la huella SHA-256 del token. */
  findSessionByToken(tokenHash: string) {
    return this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  /** Invalida una sesión al cerrar sesión o al detectar que ha caducado. */
  deleteSession(id: string) {
    return this.prisma.adminSession.delete({ where: { id } });
  }

  /** Cierra el resto de sesiones de una cuenta, por ejemplo al cambiar la contraseña. */
  deleteOtherSessions(userId: string, keepId?: string) {
    return this.prisma.adminSession.deleteMany({
      where: { userId, ...(keepId ? { NOT: { id: keepId } } : {}) },
    });
  }

  /** Cuenta de panel por id. */
  findAdminById(id: string) {
    return this.prisma.adminUser.findUnique({ where: { id } });
  }

  /** Todas las cuentas del panel, sin la contraseña en la respuesta del servicio. */
  listAdmins() {
    return this.prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } });
  }

  /** Alta de una cuenta ADMIN o STAFF. */
  createAdmin(data: Prisma.AdminUserCreateArgs['data']) {
    return this.prisma.adminUser.create({ data });
  }

  /** Cambia rol, actividad, nombre o contraseña. */
  updateAdmin(args: Prisma.AdminUserUpdateArgs) {
    return this.prisma.adminUser.update(args);
  }

  /** Administradores activos. Sirve para no dejar el panel sin ninguno. */
  countActiveAdmins() {
    return this.prisma.adminUser.count({ where: { role: 'ADMIN', active: true } });
  }
}

/**
 * DAO de productos, categorías y traducciones de producto.
 * Acepta un cliente de transacción para reservar stock junto con el pedido.
 */
@Injectable()
export class CatalogDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Lista productos con los filtros, inclusiones y orden que indique el servicio. */
  findProducts<T extends Prisma.ProductFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>[]> {
    return (tx?.product ?? this.prisma.product).findMany(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>[]>;
  }

  /** Primer producto que cumple el filtro, o null. */
  findFirstProduct<T extends Prisma.ProductFindFirstArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null> {
    return (tx?.product ?? this.prisma.product).findFirst(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null>;
  }

  /** Producto por clave única. */
  findProduct<T extends Prisma.ProductFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null> {
    return (tx?.product ?? this.prisma.product).findUnique(args) as Prisma.PrismaPromise<Prisma.ProductGetPayload<T> | null>;
  }

  /** Inserta un producto, normalmente con su traducción inicial. */
  createProduct<T extends Prisma.ProductCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).create(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  /**
   * Descuenta stock solo si queda al menos `quantity`.
   * `count === 0` significa que otra petición se llevó las unidades.
   */
  reserveStock(id: string, quantity: number, tx?: Transaction) {
    return (tx?.product ?? this.prisma.product).updateMany({
      where: { id, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
  }

  /** Actualiza precio, stock, estado u otros campos del producto. */
  updateProduct<T extends Prisma.ProductUpdateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).update(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  /** Borra el producto. Las traducciones caen en cascada según el esquema. */
  deleteProduct<T extends Prisma.ProductDeleteArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.ProductGetPayload<T>> {
    return (tx?.product ?? this.prisma.product).delete(args) as unknown as Prisma.PrismaPromise<Prisma.ProductGetPayload<T>>;
  }

  /** Cuenta productos, por ejemplo para impedir borrar una categoría ocupada. */
  countProducts(args?: Prisma.ProductCountArgs, tx?: Transaction) {
    return (tx?.product ?? this.prisma.product).count(args);
  }

  /** Lista categorías con traducciones y recuentos que pida el servicio. */
  findCategories<T extends Prisma.CategoryFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>[]> {
    return (tx?.category ?? this.prisma.category).findMany(args) as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>[]>;
  }

  /** Categoría por clave única. */
  findCategory<T extends Prisma.CategoryFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T> | null> {
    return (tx?.category ?? this.prisma.category).findUnique(args) as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T> | null>;
  }

  /** Crea una categoría y, si viene en `data`, su traducción. */
  createCategory<T extends Prisma.CategoryCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>> {
    return (tx?.category ?? this.prisma.category).create(args) as unknown as Prisma.PrismaPromise<Prisma.CategoryGetPayload<T>>;
  }

  /** Borra una categoría vacía. */
  deleteCategory<T extends Prisma.CategoryDeleteArgs>(args: T, tx?: Transaction) {
    return (tx?.category ?? this.prisma.category).delete(args);
  }

  /** Número de categorías, usado como orden inicial de una categoría nueva. */
  countCategories(tx?: Transaction) {
    return (tx?.category ?? this.prisma.category).count();
  }

  /** Crea o actualiza la ficha traducida de un producto. */
  upsertProductTranslation<T extends Prisma.ProductTranslationUpsertArgs>(args: T, tx?: Transaction) {
    return (tx?.productTranslation ?? this.prisma.productTranslation).upsert(args);
  }
}

/**
 * DAO de textos configurables del sitio (portada, contacto, envío, aviso de ejemplo).
 */
@Injectable()
export class SiteContentDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Lee las filas de contenido que cumplan el filtro (normalmente por locale). */
  findContents<T extends Prisma.SiteContentFindManyArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T>[]> {
    return (tx?.siteContent ?? this.prisma.siteContent).findMany(args) as Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T>[]>;
  }

  /** Lee un texto por clave e idioma. */
  findContent<T extends Prisma.SiteContentFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T> | null> {
    return (tx?.siteContent ?? this.prisma.siteContent).findUnique(args) as Prisma.PrismaPromise<Prisma.SiteContentGetPayload<T> | null>;
  }

  /** Crea o sustituye un único texto. */
  upsertContent<T extends Prisma.SiteContentUpsertArgs>(args: T, tx?: Transaction) {
    return (tx?.siteContent ?? this.prisma.siteContent).upsert(args);
  }

  /**
   * Guarda varios textos del mismo locale en una transacción.
   * Recorta cada valor a 8000 caracteres.
   */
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

/**
 * DAO de pedidos, numeración correlativa y eventos de pago.
 */
@Injectable()
export class OrderDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Inserta el pedido y sus líneas. */
  createOrder<T extends Prisma.OrderCreateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>> {
    return (tx?.order ?? this.prisma.order).create(args) as unknown as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>>;
  }

  /** Pedido por id o por token público, según el `where`. */
  findOrder<T extends Prisma.OrderFindUniqueArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null> {
    return (tx?.order ?? this.prisma.order).findUnique(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null>;
  }

  /** Primer pedido que cumpla un filtro no único. */
  findFirstOrder<T extends Prisma.OrderFindFirstArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null> {
    return (tx?.order ?? this.prisma.order).findFirst(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T> | null>;
  }

  /** Listado de pedidos para el panel. */
  findOrders<T extends Prisma.OrderFindManyArgs>(args: T): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>[]> {
    return this.prisma.order.findMany(args) as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>[]>;
  }

  /**
   * Cambia el pedido solo si sigue en el estado indicado.
   * `count === 0` significa que otra petición ya lo movió.
   */
  updateOrders(args: Prisma.OrderUpdateManyArgs, tx?: Transaction) {
    return (tx?.order ?? this.prisma.order).updateMany(args);
  }

  /** Actualiza estado de pago, de preparación o datos de pasarela. */
  updateOrder<T extends Prisma.OrderUpdateArgs>(args: T, tx?: Transaction): Prisma.PrismaPromise<Prisma.OrderGetPayload<T>> {
    return (tx?.order ?? this.prisma.order).update(args) as unknown as Prisma.PrismaPromise<Prisma.OrderGetPayload<T>>;
  }

  /**
   * Reserva el siguiente número de pedido dentro de la transacción de creación.
   * La primera vez el contador nace en 1001; después incrementa en 1.
   */
  nextOrderCounter(tx: Transaction) {
    return tx.counter.upsert({
      where: { id: 'order' },
      create: { id: 'order', value: 1001 },
      update: { value: { increment: 1 } },
    });
  }

  /** Busca un evento ya anotado, para no aplicar dos veces el mismo aviso. */
  findPaymentEvent(where: Prisma.PaymentEventWhereInput, tx?: Transaction) {
    return (tx?.paymentEvent ?? this.prisma.paymentEvent).findFirst({ where });
  }

  /** Anota un evento de pago (pasarela, simulación o cambio manual). */
  createPaymentEvent(args: Prisma.PaymentEventCreateArgs, tx?: Transaction) {
    return (tx?.paymentEvent ?? this.prisma.paymentEvent).create(args);
  }
}

/**
 * DAO de mensajes del formulario de contacto.
 */
@Injectable()
export class ContactMessageDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Guarda un mensaje recibido desde la tienda. */
  create(data: Prisma.ContactMessageCreateArgs['data']) {
    return this.prisma.contactMessage.create({ data });
  }

  /** Lista mensajes para el panel. */
  findMany(args: Prisma.ContactMessageFindManyArgs) {
    return this.prisma.contactMessage.findMany(args);
  }

  /** Marca un mensaje como leído o no leído. */
  update(args: Prisma.ContactMessageUpdateArgs) {
    return this.prisma.contactMessage.update(args);
  }
}

/**
 * DAO de cuentas de cliente de la tienda y de sus sesiones.
 * No comparte tabla con el personal del panel.
 */
@Injectable()
export class CustomerDao {
  constructor(private readonly prisma: PrismaService) {}

  /** Cliente por correo ya normalizado. */
  findByEmail(email: string) {
    return this.prisma.customer.findUnique({ where: { email } });
  }

  /** Alta de una cuenta de cliente. La contraseña llega ya cifrada. */
  create(data: Prisma.CustomerCreateArgs['data']) {
    return this.prisma.customer.create({ data });
  }

  /** Sesión de cliente. */
  createSession(data: Prisma.CustomerSessionCreateArgs['data']) {
    return this.prisma.customerSession.create({ data });
  }

  /** Sesión y cliente a partir de la huella del token. */
  findSessionByToken(tokenHash: string) {
    return this.prisma.customerSession.findUnique({
      where: { tokenHash },
      include: { customer: true },
    });
  }

  /** Cierra una sesión de cliente. */
  deleteSession(id: string) {
    return this.prisma.customerSession.delete({ where: { id } });
  }
}
