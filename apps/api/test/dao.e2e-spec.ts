import { execSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, rmSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import {
  AdminDao,
  CatalogDao,
  ContactMessageDao,
  OrderDao,
  SiteContentDao,
} from '../src/prisma/dao/data-access.dao';
import { PrismaService } from '../src/prisma/prisma.service';

describe('DAO de persistencia', () => {
  let prisma: PrismaClient;
  let adminDao: AdminDao;
  let catalogDao: CatalogDao;
  let contentDao: SiteContentDao;
  let orderDao: OrderDao;
  let contactDao: ContactMessageDao;

  beforeAll(async () => {
    rmSync('data/test.db', { force: true });
    rmSync('data/test.db-journal', { force: true });
    mkdirSync('data', { recursive: true });
    closeSync(openSync('data/test.db', 'a'));
    execSync('node scripts/with-env.mjs prisma db push --schema prisma/.schema.active.prisma --skip-generate', {
      stdio: 'inherit',
      env: process.env,
    });
    prisma = new PrismaClient();
    await prisma.$connect();
    const db = prisma as unknown as PrismaService;
    adminDao = new AdminDao(db);
    catalogDao = new CatalogDao(db);
    contentDao = new SiteContentDao(db);
    orderDao = new OrderDao(db);
    contactDao = new ContactMessageDao(db);
  }, 60_000);

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('guarda y recupera la cuenta de administración y su sesión', async () => {
    await prisma.adminUser.create({
      data: { email: 'dao@behonush.test', passwordHash: 'hash-de-prueba' },
    });

    const user = await adminDao.findAdminByEmail('dao@behonush.test');
    expect(user?.passwordHash).toBe('hash-de-prueba');

    const session = await adminDao.createSession({
      userId: user!.id,
      tokenHash: 'huella-de-token',
      csrfToken: 'csrf-de-prueba',
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
    });
    const found = await adminDao.findSessionByToken('huella-de-token');
    expect(found?.id).toBe(session.id);
    expect(found?.user.email).toBe('dao@behonush.test');

    await adminDao.deleteSession(session.id);
    await expect(adminDao.findSessionByToken('huella-de-token')).resolves.toBeNull();
  });

  it('crea, actualiza, cuenta y borra categoría y producto', async () => {
    const category = await catalogDao.createCategory({
      data: {
        slug: 'tabletas',
        sortOrder: 1,
        translations: { create: { locale: 'es', name: 'Tabletas', description: 'Tabletas de prueba' } },
      },
    });
    expect(await catalogDao.countCategories()).toBe(1);

    const product = await catalogDao.createProduct({
      data: {
        slug: 'tableta-prueba',
        priceCents: 650,
        stock: 4,
        categoryId: category.id,
        translations: { create: { locale: 'es', name: 'Tableta prueba', description: 'Cacao' } },
      },
    });
    const listed = await catalogDao.findProducts({ where: { slug: 'tableta-prueba' } });
    expect(listed).toHaveLength(1);
    expect(listed[0].priceCents).toBe(650);

    await catalogDao.updateProduct({ where: { id: product.id }, data: { stock: { decrement: 1 } } });
    const after = await catalogDao.findProduct({ where: { id: product.id } });
    expect(after?.stock).toBe(3);
    expect(await catalogDao.countProducts({ where: { categoryId: category.id } })).toBe(1);

    await catalogDao.upsertProductTranslation({
      where: { productId_locale: { productId: product.id, locale: 'es' } },
      create: { productId: product.id, locale: 'es', name: 'Nueva', description: 'Nueva' },
      update: { name: 'Tableta renombrada' },
    });
    const renamed = await catalogDao.findFirstProduct({
      where: { id: product.id },
      include: { translations: true },
    });
    expect(renamed?.translations[0].name).toBe('Tableta renombrada');

    await catalogDao.deleteProduct({ where: { id: product.id } });
    expect(await catalogDao.countProducts()).toBe(0);
    await catalogDao.deleteCategory({ where: { id: category.id } });
    expect(await catalogDao.countCategories()).toBe(0);
  });

  it('numera pedidos, guarda líneas y recorta los textos del sitio', async () => {
    const first = await prisma.$transaction((tx) => orderDao.nextOrderCounter(tx));
    const second = await prisma.$transaction((tx) => orderDao.nextOrderCounter(tx));
    expect(first.value).toBe(1001);
    expect(second.value).toBe(1002);

    const order = await orderDao.createOrder({
      data: {
        number: 'BH-TEST-1001',
        publicToken: 'token-publico-de-pedido',
        email: 'cliente@example.com',
        customerName: 'Cliente',
        addressLine: 'Calle 1',
        city: 'Santa Cruz',
        postalCode: '38001',
        paymentMethod: 'transfer',
        subtotalCents: 650,
        totalCents: 650,
        provider: 'pending',
        providerMode: 'mock',
        items: { create: [{ name: 'Tableta', unitPriceCents: 650, quantity: 1 }] },
      },
      include: { items: true },
    });
    const found = await orderDao.findOrder({ where: { publicToken: 'token-publico-de-pedido' }, include: { items: true } });
    expect(found?.id).toBe(order.id);
    expect(found?.items).toHaveLength(1);

    const listed = await orderDao.findOrders({ where: { id: order.id } });
    expect(listed).toHaveLength(1);

    await orderDao.updateOrder({ where: { id: order.id }, data: { paymentStatus: 'paid' } });
    expect((await orderDao.findOrder({ where: { id: order.id } }))?.paymentStatus).toBe('paid');

    await orderDao.createPaymentEvent({
      data: { orderId: order.id, provider: 'admin', type: 'admin:paid' },
    });
    expect(await prisma.paymentEvent.count({ where: { orderId: order.id } })).toBe(1);

    const longValue = 'x'.repeat(8100);
    await contentDao.upsertMany([['shipping_cents', longValue]], 'es');
    const content = await contentDao.findContent({ where: { key_locale: { key: 'shipping_cents', locale: 'es' } } });
    expect(content?.value).toHaveLength(8000);
    const rows = await contentDao.findContents({ where: { key: 'shipping_cents' } });
    expect(rows).toHaveLength(1);
  });

  it('crea, lista y marca como leído un mensaje de contacto', async () => {
    const message = await contactDao.create({
      name: 'Ana',
      email: 'ana@example.com',
      message: '¿Tenéis tableta al 70 %?',
    });
    const rows = await contactDao.findMany({ where: { id: message.id } });
    expect(rows[0].read).toBe(false);

    const updated = await contactDao.update({ where: { id: message.id }, data: { read: true } });
    expect(updated.read).toBe(true);
  });
});
