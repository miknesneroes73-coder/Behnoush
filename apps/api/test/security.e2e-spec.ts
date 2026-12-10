import { execSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, rmSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { clearAllLoginAttempts } from '../src/auth/login-attempts';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { signRedsys } from '../src/payments/redsys';

async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ rawBody: true });
  configureApp(app);
  await app.init();
  return app;
}

describe('Controles de pago, reserva y semilla', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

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
    prisma = new PrismaClient();
    app = await createApp();
  }, 60_000);

  afterAll(async () => {
    delete process.env.REDSYS_MERCHANT_CODE;
    delete process.env.REDSYS_SECRET_KEY;
    await app?.close();
    await prisma?.$disconnect();
  });

  it('libera el stock de una transferencia pendiente demasiado antigua', async () => {
    const before = await request(app.getHttpServer()).get('/api/products/mini-2-chocolates').expect(200);
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'mini-2-chocolates', quantity: 1 }],
        email: 'reserva@example.com',
        customerName: 'Reserva',
        addressLine: 'Calle 1',
        city: 'Santa Cruz',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(201);
    await prisma.order.update({
      where: { number: created.body.order.number },
      data: { createdAt: new Date(Date.now() - 49 * 60 * 60 * 1000) },
    });
    await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'signature-9-chocolates', quantity: 1 }],
        email: 'otra@example.com',
        customerName: 'Otra',
        addressLine: 'Calle 2',
        city: 'Santa Cruz',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(201);
    const after = await request(app.getHttpServer()).get('/api/products/mini-2-chocolates').expect(200);
    expect(after.body.stock).toBe(before.body.stock);
    const expired = await prisma.order.findUnique({ where: { number: created.body.order.number } });
    expect(expired?.paymentStatus).toBe('cancelled');
    expect(expired?.stockHeld).toBe(false);
  });

  it('rechaza un aviso Redsys cuyo importe no es el del pedido', async () => {
    process.env.REDSYS_MERCHANT_CODE = '999008881';
    process.env.REDSYS_SECRET_KEY = Buffer.from('a'.repeat(24)).toString('base64');
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'mini-2-chocolates', quantity: 1 }],
        email: 'redsys@example.com',
        customerName: 'Redsys',
        addressLine: 'Calle 1',
        city: 'Santa Cruz',
        postalCode: '38001',
        paymentMethod: 'bizum',
      })
      .expect(201);
    const order = await prisma.order.findUniqueOrThrow({ where: { number: created.body.order.number } });
    const params = {
      Ds_Amount: '1',
      Ds_Currency: '978',
      Ds_Order: order.providerRef,
      Ds_MerchantCode: '999008881',
      Ds_Response: '0',
    };
    const encoded = Buffer.from(JSON.stringify(params)).toString('base64');
    const signature = signRedsys(encoded, order.providerRef, process.env.REDSYS_SECRET_KEY);
    await request(app.getHttpServer())
      .post('/api/payments/redsys/notify')
      .send({ Ds_MerchantParameters: encoded, Ds_Signature: signature })
      .expect(400);
    const stored = await prisma.order.findUnique({ where: { id: order.id } });
    expect(stored?.paymentStatus).toBe('pending');
  });

  it('no deja que X-Forwarded-For reinicie el límite de acceso', async () => {
    clearAllLoginAttempts();
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await request(app.getHttpServer())
        .post('/api/admin/login')
        .set('X-Forwarded-For', `203.0.113.${attempt}`)
        .send({ email: 'xff@behonush.test', password: 'clave-mala-123' })
        .expect(401);
    }
    await request(app.getHttpServer())
      .post('/api/admin/login')
      .set('X-Forwarded-For', '198.51.100.20')
      .send({ email: 'xff@behonush.test', password: 'clave-mala-123' })
      .expect(429);
  });

  it('no refleja un origen desconocido en CORS', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).not.toBe('https://evil.example');
  });

  it('no pisa el stock al volver a sembrar sin SEED_OVERWRITE', async () => {
    const product = await prisma.product.findFirstOrThrow({ where: { slug: 'mini-2-chocolates' } });
    await prisma.product.update({ where: { id: product.id }, data: { stock: 3 } });
    await prisma.siteContent.update({
      where: { key_locale: { key: 'catalog_version', locale: 'es' } },
      data: { value: 'version-anterior' },
    });
    execSync('pnpm exec tsx prisma/seed.ts', { stdio: 'inherit', env: { ...process.env, SEED_OVERWRITE: 'false' } });
    const after = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(after.stock).toBe(3);
  });
});
