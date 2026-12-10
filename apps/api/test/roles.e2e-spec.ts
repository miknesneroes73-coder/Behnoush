import { execSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, rmSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ rawBody: true });
  configureApp(app);
  await app.init();
  return app;
}

describe('Roles y cuentas', () => {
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

  it('deja al personal gestionar el catálogo y le niega usuarios, textos y cobros', async () => {
    const staff = request.agent(app.getHttpServer());
    const login = await staff
      .post('/api/admin/login')
      .send({ email: 'staff.taller@example.com', password: 'Taller-Staff-8246' })
      .expect(201);
    expect(login.body.role).toBe('STAFF');
    const csrf = login.body.csrfToken as string;

    await staff.get('/api/admin/products').expect(200);
    await staff.get('/api/admin/users').expect(403);
    await staff
      .put('/api/admin/content')
      .set('x-csrf-token', csrf)
      .send({ values: { shop_name: 'No permitido' } })
      .expect(403);

    const categories = await staff.get('/api/categories').expect(200);
    const created = await staff
      .post('/api/admin/products')
      .set('x-csrf-token', csrf)
      .send({
        name: 'Tableta de prueba de personal',
        description: 'Solo para el test de roles',
        priceCents: 500,
        stock: 3,
        categoryId: categories.body[0].id,
      })
      .expect(201);
    expect(created.body.name).toBe('Tableta de prueba de personal');

    const order = await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'mini-2-chocolates', quantity: 1 }],
        email: 'cliente@example.com',
        customerName: 'Cliente Ejemplo',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(201);
    const orders = await staff.get('/api/admin/orders').expect(200);
    const stored = orders.body.find((item: { number: string }) => item.number === order.body.order.number);
    await staff
      .patch(`/api/admin/orders/${stored.id}`)
      .set('x-csrf-token', csrf)
      .send({ paymentStatus: 'paid' })
      .expect(403);
  });

  it('permite a ADMIN crear y desactivar personal, y protege al último administrador', async () => {
    const admin = request.agent(app.getHttpServer());
    const login = await admin
      .post('/api/admin/login')
      .send({ email: 'admin@behonush.test', password: 'test-password-123' })
      .expect(201);
    expect(login.body.role).toBe('ADMIN');
    const csrf = login.body.csrfToken as string;

    const users = await admin.get('/api/admin/users').expect(200);
    const self = users.body.find((user: { email: string }) => user.email === 'admin@behonush.test');
    await admin.patch(`/api/admin/users/${self.id}`).set('x-csrf-token', csrf).send({ active: false }).expect(400);

    const created = await admin
      .post('/api/admin/users')
      .set('x-csrf-token', csrf)
      .send({
        email: 'staff.nuevo@example.com',
        password: 'Nuevo-Staff-8246',
        role: 'STAFF',
        name: 'Staff Nuevo',
      })
      .expect(201);
    expect(created.body.role).toBe('STAFF');
    expect(created.body.passwordHash).toBeUndefined();

    await admin.patch(`/api/admin/users/${created.body.id}`).set('x-csrf-token', csrf).send({ active: false }).expect(200);
    await request(app.getHttpServer())
      .post('/api/admin/login')
      .send({ email: 'staff.nuevo@example.com', password: 'Nuevo-Staff-8246' })
      .expect(401);

    const paid = await admin.get('/api/admin/orders').expect(200);
    const pending = paid.body.find((item: { paymentStatus: string }) => item.paymentStatus === 'pending');
    await admin
      .patch(`/api/admin/orders/${pending.id}`)
      .set('x-csrf-token', csrf)
      .send({ paymentStatus: 'paid' })
      .expect(200);
  });

  it('registra un cliente y le enseña solo los pedidos de su correo', async () => {
    const customer = request.agent(app.getHttpServer());
    const register = await customer
      .post('/api/account/register')
      .send({ name: 'Nuria Cliente', email: 'nuria.cliente@example.com', password: 'Nuria-Cliente-8246' })
      .expect(201);
    expect(register.body.email).toBe('nuria.cliente@example.com');

    await customer.get('/api/admin/products').expect(401);
    await customer.get('/api/account/orders').expect(200).expect(({ body }) => {
      expect(body).toEqual([]);
    });

    await request(app.getHttpServer())
      .post('/api/orders')
      .send({
        items: [{ slug: 'mini-2-chocolates', quantity: 1 }],
        email: 'nuria.cliente@example.com',
        customerName: 'Nuria Cliente',
        addressLine: 'Calle del Cacao 12',
        city: 'Santa Cruz de Tenerife',
        postalCode: '38001',
        paymentMethod: 'transfer',
      })
      .expect(201);

    const orders = await customer.get('/api/account/orders').expect(200);
    expect(orders.body).toHaveLength(1);
    expect(orders.body[0].email).toBe('nuria.cliente@example.com');

    await request(app.getHttpServer())
      .post('/api/account/register')
      .send({ name: 'Nuria Cliente', email: 'nuria.cliente@example.com', password: 'Nuria-Cliente-8246' })
      .expect(409);
  });
});
