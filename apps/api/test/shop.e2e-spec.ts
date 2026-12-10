import { execSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, rmSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { clearAllLoginAttempts } from '../src/auth/login-attempts';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

function cookieHeader(value: string | string[] | undefined): string {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return list.map((item) => item.split(';')[0]).join('; ');
}

async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ rawBody: true });
  configureApp(app);
  await app.init();
  return app;
}

describe('Behonush', () => {
  let app: INestApplication;

  beforeAll(async () => {
    rmSync('data/test.db', { force: true });
    rmSync('data/test.db-journal', { force: true });
    mkdirSync('data', { recursive: true });
    closeSync(openSync('data/test.db', 'a'));
    execSync('node scripts/with-env.mjs prisma db push --schema prisma/.schema.active.prisma --skip-generate', {
      stdio: 'inherit',
      env: process.env,
    });
    execSync('pnpm exec tsx prisma/seed.ts', { stdio: 'inherit', env: process.env });
    app = await createApp();
  }, 60_000);

  afterAll(async () => {
    await app?.close();
  });

  it('calcula el total del carrito con los precios guardados', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/cart/quote')
      .send({
        items: [
          { slug: 'mini-2-chocolates', quantity: 2 },
          { slug: 'signature-9-chocolates', quantity: 1 },
        ],
      })
      .expect(201);

    expect(response.body.subtotalCents).toBe(850 * 2 + 2490);
    expect(response.body.totalCents).toBe(response.body.subtotalCents);
    expect(response.body.items[0].unitPriceCents).toBe(850);
  });

  it('rechaza un precio enviado por el cliente', async () => {
    await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'tableta-negra-70', quantity: 1, priceCents: 1 }],
        email: 'cliente@example.com',
        customerName: 'Cliente Ejemplo',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(400);
  });

  it('crea un pedido con el precio de la base de datos y reserva el stock', async () => {
    const before = await request(app.getHttpServer()).get('/api/products/mini-2-chocolates').expect(200);
    const response = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'mini-2-chocolates', quantity: 2 }],
        email: 'cliente@example.com',
        customerName: 'Cliente Ejemplo',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'bizum',
      })
      .expect(201);

    expect(response.body.order.totalCents).toBe(850 * 2);
    expect(response.body.order.paymentStatus).toBe('pending');
    expect(response.body.payment.mode).toBe('mock');
    expect(response.body.payment.kind).toBe('mock');
    const after = await request(app.getHttpServer()).get('/api/products/mini-2-chocolates').expect(200);
    expect(after.body.stock).toBe(before.body.stock - 2);

    const paid = await request(app.getHttpServer())
      .post('/api/payments/mock/complete')
      .send({ publicToken: response.body.order.publicToken, outcome: 'paid' })
      .expect(201);
    expect(paid.body.paymentStatus).toBe('paid');
  });

  it('devuelve el stock si el pago con tarjeta de demostración se rechaza', async () => {
    const before = await request(app.getHttpServer()).get('/api/products/signature-9-chocolates').expect(200);
    const response = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'signature-9-chocolates', quantity: 1 }],
        email: 'cliente@example.com',
        customerName: 'Cliente Ejemplo',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'card',
      })
      .expect(201);

    expect(response.body.payment.provider).toBe('mock-stripe');
    await request(app.getHttpServer())
      .post('/api/payments/mock/complete')
      .send({ publicToken: response.body.order.publicToken, outcome: 'failed' })
      .expect(201);
    const after = await request(app.getHttpServer()).get('/api/products/signature-9-chocolates').expect(200);
    expect(after.body.stock).toBe(before.body.stock);
  });

  it('deja la transferencia pendiente hasta que administración la marca pagada', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'grand-seleccion-48-bombones', quantity: 1 }],
        email: 'regalo@example.com',
        customerName: 'Regalo Ejemplo',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(201);

    expect(created.body.order.paymentStatus).toBe('pending');
    expect(created.body.payment.kind).toBe('instructions');
    expect(created.body.payment.instructions.reference).toBe(created.body.order.number);
    expect(created.body.payment.instructions.iban).toBe('');
    expect(created.body.payment.instructions.accountHolder).toBe('Benush Chocolatiere, S.L.');

    await request(app.getHttpServer()).get('/api/admin/orders').expect(401);
    await request(app.getHttpServer())
      .post('/api/admin/login')
      .send({ email: 'admin@behonush.test', password: 'clave-mala-123' })
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/api/admin/login')
      .send({ email: 'admin@behonush.test', password: 'test-password-123' })
      .expect(201);
    const cookie = cookieHeader(login.headers['set-cookie']);
    expect(cookie).toContain('behonush_admin');
    const csrf = login.body.csrfToken as string;

    const orders = await request(app.getHttpServer()).get('/api/admin/orders').set('Cookie', cookie).expect(200);
    const order = orders.body.find((item: { number: string }) => item.number === created.body.order.number);
    expect(order.paymentStatus).toBe('pending');

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order.id}`)
      .set('Cookie', cookie)
      .send({ paymentStatus: 'paid' })
      .expect(403);

    const updated = await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order.id}`)
      .set('Cookie', cookie)
      .set('x-csrf-token', csrf)
      .send({ paymentStatus: 'paid' })
      .expect(200);
    expect(updated.body.paymentStatus).toBe('paid');
  });

  it('guarda el mensaje de contacto y lo muestra en administración', async () => {
    await request(app.getHttpServer())
      .post('/api/contact')
      .send({
        name: 'Ana Ejemplo',
        email: 'ana@example.com',
        message: '¿Puedo ver el obrador el sábado?',
      })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/api/admin/login')
      .send({ email: 'admin@behonush.test', password: 'test-password-123' })
      .expect(201);
    const messages = await request(app.getHttpServer())
      .get('/api/admin/messages')
      .set('Cookie', cookieHeader(login.headers['set-cookie']))
      .expect(200);
    expect(messages.body.some((item: { message: string }) => item.message.includes('obrador'))).toBe(true);
  });

  it('guarda la dirección de la tienda y una imagen de producto', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/admin/login')
      .send({ email: 'admin@behonush.test', password: 'test-password-123' })
      .expect(201);
    const cookie = cookieHeader(login.headers['set-cookie']);
    const csrf = login.body.csrfToken as string;

    await request(app.getHttpServer())
      .put('/api/admin/content')
      .set('Cookie', cookie)
      .set('x-csrf-token', csrf)
      .send({
        locale: 'es',
        values: {
          contact_street: 'Calle Nueva 9',
          contact_postal: '35002',
          contact_locality: 'Telde',
          contact_phone: '+34 928 11 22 33',
          iban_holder: 'Behonush Telde',
        },
      })
      .expect(200);

    const content = await request(app.getHttpServer()).get('/api/content?locale=es').expect(200);
    expect(content.body.contact_street).toBe('Calle Nueva 9');
    expect(content.body.contact_locality).toBe('Telde');
    expect(content.body.contact_phone).toBe('+34 928 11 22 33');

    const products = await request(app.getHttpServer()).get('/api/admin/products').set('Cookie', cookie).expect(200);
    const product = products.body.find((item: { slug: string }) => item.slug === 'grand-seleccion-48-bombones');
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const uploaded = await request(app.getHttpServer())
      .post(`/api/admin/products/${product.id}/image`)
      .set('Cookie', cookie)
      .set('x-csrf-token', csrf)
      .attach('file', png, { filename: 'punto.png', contentType: 'image/png' })
      .expect(201);
    expect(uploaded.body.path).toMatch(/^\/uploads\/.+\.png$/);

    const linked = await request(app.getHttpServer())
      .patch(`/api/admin/products/${product.id}`)
      .set('Cookie', cookie)
      .set('x-csrf-token', csrf)
      .send({
        name: 'Bombones pintados a mano',
        description: 'Descripción editada en la prueba',
        priceCents: 2700,
        stock: product.stock,
        categoryId: product.categoryId,
        imageUrl: 'https://example.com/bombon.jpg',
      })
      .expect(200);
    expect(linked.body.imagePath).toBe('https://example.com/bombon.jpg');
    expect(linked.body.description).toBe('Descripción editada en la prueba');
    expect(linked.body.priceCents).toBe(2700);

    const pub = await request(app.getHttpServer()).get('/api/products/grand-seleccion-48-bombones').expect(200);
    expect(pub.body.description).toBe('Descripción editada en la prueba');
    expect(pub.body.priceCents).toBe(2700);
    expect(pub.body.imagePath).toBe('https://example.com/bombon.jpg');
  });

  it('limita los intentos de acceso y el formulario de contacto', async () => {
    clearAllLoginAttempts();
    const limited = await createApp();
    try {
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await request(limited.getHttpServer())
          .post('/api/admin/login')
          .send({ email: 'admin@behonush.test', password: 'clave-mala-123' })
          .expect(401);
      }
      await request(limited.getHttpServer())
        .post('/api/admin/login')
        .send({ email: 'admin@behonush.test', password: 'clave-mala-123' })
        .expect(429);

      for (let attempt = 0; attempt < 12; attempt += 1) {
        await request(limited.getHttpServer())
          .post('/api/contact')
          .send({ name: 'Ana', email: 'ana@example.com', message: 'Mensaje de prueba largo' })
          .expect(201);
      }
      await request(limited.getHttpServer())
        .post('/api/contact')
        .send({ name: 'Ana', email: 'ana@example.com', message: 'Mensaje de prueba largo' })
        .expect(429);
    } finally {
      await limited.close();
    }
  });
});
