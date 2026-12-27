import { config } from 'dotenv';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { CATALOG_VERSION, categories, contentEs, products } from './example-data';
import { demoCustomers, demoStaff, demoAccountsEnabled } from './demo-accounts';

config({ path: '.env' });
config({ path: '../../.env' });

const prisma = new PrismaClient();

function copySeedImages() {
  const source = join(process.cwd(), 'seed-images');
  const destination = process.env.UPLOAD_DIR || join(process.cwd(), 'uploads');
  mkdirSync(destination, { recursive: true });
  if (!existsSync(source)) return;
  for (const file of readdirSync(source)) {
    const target = join(destination, file);
    if (!existsSync(target)) copyFileSync(join(source, file), target);
  }
}

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 8) {
    throw new Error('Define ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 8 caracteres) antes de sembrar.');
  }
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    if (process.env.ADMIN_RESET_PASSWORD === 'true') {
      await prisma.adminUser.update({
        where: { id: existing.id },
        data: { passwordHash: await bcrypt.hash(password, 10) },
      });
      console.log(`Contraseña restablecida por ADMIN_RESET_PASSWORD: ${email}`);
    }
    return;
  }
  if ((await prisma.adminUser.count()) > 0) return;
  await prisma.adminUser.create({
    data: { email, name: 'Administración', passwordHash: await bcrypt.hash(password, 10), role: 'ADMIN', active: true },
  });
  console.log(`Cuenta de administración creada: ${email}`);
}

async function ensureDemoAccounts() {
  if (!demoAccountsEnabled()) {
    console.log('Cuentas de demostración omitidas en producción. Define SEED_DEMO_USERS=true para crearlas.');
    return;
  }
  for (const account of demoStaff) {
    const email = account.email.toLowerCase();
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) continue;
    await prisma.adminUser.create({
      data: {
        email,
        name: account.name,
        role: account.role,
        active: true,
        passwordHash: await bcrypt.hash(account.password, 10),
      },
    });
    console.log(`Cuenta de panel de demostración: ${email} (${account.role})`);
  }
  for (const account of demoCustomers) {
    const email = account.email.toLowerCase();
    const existing = await prisma.customer.findUnique({ where: { email } });
    if (existing) continue;
    await prisma.customer.create({
      data: {
        email,
        name: account.name,
        active: true,
        passwordHash: await bcrypt.hash(account.password, 10),
      },
    });
    console.log(`Cuenta de cliente de demostración: ${email}`);
  }
}

function overwriteExamples(): boolean {
  return process.env.SEED_OVERWRITE === 'true';
}

async function writeExamples() {
  const overwrite = overwriteExamples();
  if (overwrite) {
    await prisma.product.deleteMany({ where: { isExample: true } });
    const leftover = await prisma.category.findMany({ include: { _count: { select: { products: true } } } });
    for (const category of leftover) {
      if (category._count.products === 0) {
        await prisma.category.delete({ where: { id: category.id } });
      }
    }
  }

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      create: {
        slug: category.slug,
        sortOrder: category.sortOrder,
        translations: { create: { locale: 'es', name: category.name, description: category.description } },
      },
      update: overwrite ? { sortOrder: category.sortOrder } : {},
    });
    const stored = await prisma.category.findUniqueOrThrow({ where: { slug: category.slug } });
    await prisma.categoryTranslation.upsert({
      where: { categoryId_locale: { categoryId: stored.id, locale: 'es' } },
      create: { categoryId: stored.id, locale: 'es', name: category.name, description: category.description },
      update: overwrite ? { name: category.name, description: category.description } : {},
    });
  }

  for (const [index, product] of products.entries()) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: product.category } });
    await prisma.product.upsert({
      where: { slug: product.slug },
      create: {
        slug: product.slug,
        priceCents: product.priceCents,
        stock: product.stock,
        categoryId: category.id,
        imagePath: product.image,
        active: true,
        isExample: product.isExample,
        draft: product.draft,
        weightGrams: product.weightGrams,
        cocoaPercent: product.cocoaPercent,
        featured: product.featured,
        sortOrder: index,
        translations: {
          create: {
            locale: 'es',
            name: product.name,
            description: product.description,
            story: product.story,
            ingredients: product.ingredients,
            allergens: product.allergens,
          },
        },
      },
      update: overwrite
        ? {
            priceCents: product.priceCents,
            stock: product.stock,
            categoryId: category.id,
            imagePath: product.image,
            isExample: product.isExample,
            draft: product.draft,
            weightGrams: product.weightGrams,
            cocoaPercent: product.cocoaPercent,
            featured: product.featured,
            sortOrder: index,
            active: true,
          }
        : {},
    });
    const stored = await prisma.product.findUniqueOrThrow({ where: { slug: product.slug } });
    await prisma.productTranslation.upsert({
      where: { productId_locale: { productId: stored.id, locale: 'es' } },
      create: {
        productId: stored.id,
        locale: 'es',
        name: product.name,
        description: product.description,
        story: product.story,
        ingredients: product.ingredients,
        allergens: product.allergens,
      },
      update: overwrite
        ? {
            name: product.name,
            description: product.description,
            story: product.story,
            ingredients: product.ingredients,
            allergens: product.allergens,
          }
        : {},
    });
  }

  for (const [key, value] of Object.entries(contentEs)) {
    await prisma.siteContent.upsert({
      where: { key_locale: { key, locale: 'es' } },
      create: { key, locale: 'es', value },
      update: overwrite ? { value } : {},
    });
  }
  await prisma.siteContent.upsert({
    where: { key_locale: { key: 'catalog_version', locale: 'es' } },
    create: { key: 'catalog_version', locale: 'es', value: CATALOG_VERSION },
    update: overwrite ? { value: CATALOG_VERSION } : {},
  });
}

async function main() {
  copySeedImages();
  await ensureAdmin();
  await ensureDemoAccounts();
  const version = await prisma.siteContent.findUnique({
    where: { key_locale: { key: 'catalog_version', locale: 'es' } },
  });
  if (version?.value === CATALOG_VERSION && (await prisma.product.count()) > 0) {
    console.log('El catálogo de ejemplo ya está en esta versión.');
    return;
  }
  await writeExamples();
  console.log('Datos de ejemplo listos.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
