import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

const screenshotDir = path.resolve(__dirname, '..', 'screenshots');
const shotProjects: Record<string, string> = {
  'chromium-mobile': 'mobile_header_chromium.png',
  'webkit-mobile': 'mobile_header_webkit_iphone.png',
  'firefox-mobile': 'mobile_header_firefox.png',
  'chromium-desktop': 'desktop_header_chromium.png',
};

function cartLink(page: Page) {
  return page.getByRole('banner').getByRole('link', { name: /Carrito/ });
}

async function expectFullyInViewport(locator: Locator, page: Page) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.y).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual((viewport!.width ?? 0) + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual((viewport!.height ?? 0) + 1);
}

async function addFirstInStockProduct(page: Page) {
  await page.goto('/productos');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const cards = page.locator('.product-card');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  for (let index = 0; index < total; index += 1) {
    await cards.nth(index).locator('a').first().click();
    await expect(page).toHaveURL(/\/productos\/[^/?#]+$/);
    const add = page.getByRole('button', { name: 'Añadir a la cesta', exact: true });
    const soldOut = page.getByRole('button', { name: 'Agotado', exact: true });
    await expect(add.or(soldOut)).toBeVisible();
    if (await add.isVisible()) {
      await add.click();
      await expect(page.getByRole('button', { name: 'Añadido a la cesta' })).toBeVisible();
      return;
    }
    await page.goto('/productos');
  }
  throw new Error('Ningún producto del catálogo admite añadirse a la cesta.');
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('behonush-cart'));
});

test('home, catalogue, contact and admin login load', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Productos destacados' })).toBeVisible();
  await expect(page.getByText('Envío GRATIS desde 149€')).toBeVisible();
  await expect(page.locator('.hero-banner img')).toBeVisible();
  await expectFullyInViewport(cartLink(page), page);
  if (testInfo.project.name === 'chromium-desktop') {
    mkdirSync(screenshotDir, { recursive: true });
    const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}home_desktop.png`) });
  }
  if (testInfo.project.name === 'chromium-mobile') {
    mkdirSync(screenshotDir, { recursive: true });
    const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}home_mobile.png`) });
  }

  await page.goto('/productos');
  await expect(page.getByRole('heading', { name: 'Cajas de bombones' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Grand/ })).toBeVisible();
  await page.getByRole('button', { name: /Categoría/ }).click();
  await expect(page.locator('a[href="/productos?categoria=bombones"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('a[href="/productos?categoria=bombones"]')).toBeHidden();
  await expect(page.getByText(/84,00/).first()).toBeVisible();
  await page.locator('.product-grid').scrollIntoViewIfNeeded();
  if (testInfo.project.name === 'chromium-desktop') {
    const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}catalogue_desktop.png`) });
  }

  await page.goto('/contacto');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/contacto/i);

  await page.goto('/admin/login');
  await expect(page.getByRole('heading', { name: 'Entrar en el obrador' })).toBeVisible();
  await expect(page.getByLabel('Correo')).toBeVisible();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
});

test('individual bonbons are visible but not for sale until a price is set', async ({ page }, testInfo) => {
  await page.goto('/productos?categoria=bombones');
  await expect(page.getByRole('button', { name: 'Categoría: Bombones' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Categoría: Bombones' }).click();
  await expect(page.locator('a.filter-btn.is-on', { hasText: 'Bombones' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: /Baileys/ })).toBeVisible();
  await expect(page.getByText('Precio próximamente').first()).toBeVisible();
  const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
  if (testInfo.project.name === 'chromium-desktop' || testInfo.project.name === 'chromium-mobile') {
    mkdirSync(screenshotDir, { recursive: true });
    const viewport = testInfo.project.name.endsWith('mobile') ? 'mobile' : 'desktop';
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}bombones_${viewport}.png`) });
  }
  await page.getByRole('link', { name: /Baileys/ }).click();
  await expect(page.getByRole('heading', { name: 'Baileys' })).toBeVisible();
  await expect(page.getByText(/ganache cremoso de chocolate con leche y Baileys/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Precio próximamente' })).toBeDisabled();
  if (testInfo.project.name === 'chromium-desktop') {
    await page.locator('h1').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}bonbon_detail_desktop.png`) });
  }
});

test('admin can edit a bonbon and the public page follows', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'One admin edit is enough');
  const email = process.env.ADMIN_E2E_EMAIL || 'admin@behonush.test';
  const password = process.env.ADMIN_E2E_PASSWORD || (process.env.PLAYWRIGHT_BASE_URL ? '' : 'local-e2e-password-not-used');
  test.skip(!password, 'Set ADMIN_E2E_PASSWORD to edit the live admin');

  const marker = `nota-de-prueba-${Date.now()}`;
  const probe = `${tmpdir()}/behonush-probe.png`;
  writeFileSync(
    probe,
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    ),
  );

  await page.goto('/admin/login');
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/admin\/productos/);

  const row = page.locator('tr', { hasText: 'Merengue de café' });
  await row.getByRole('link', { name: 'Editar' }).click();
  await expect(page).toHaveURL(/\/admin\/productos\/.+/);
  const editorUrl = page.url();
  const description = page.locator('label.field', { hasText: 'Descripción' }).locator('textarea');
  const price = page.locator('label.field', { hasText: 'Precio (euros)' }).locator('input');
  const imageUrl = page.locator('label.field', { hasText: 'URL de la imagen' }).locator('input');
  await expect(description).toHaveValue(/merengue de café/i);
  const originalDescription = await description.inputValue();
  const originalPrice = await price.inputValue();
  const originalImageUrl = await imageUrl.inputValue();
  try {
    await description.fill(`${originalDescription} ${marker}`);
    await price.fill('1,50');
    await page.locator('input[type="file"]').setInputFiles(probe);
    await expect(page.locator('form img')).toHaveAttribute('src', /\/uploads\//);
    const updatedProduct = page.waitForResponse(
      (response) => response.url().includes('/api/admin/products/') && response.request().method() === 'PATCH',
    );
    await page.getByRole('button', { name: 'Guardar' }).click();
    expect((await updatedProduct).status()).toBe(200);
    await expect(page.getByText('Cambios guardados.')).toBeVisible();

    await page.goto('/productos/bombon-merengue-cafe');
    await expect(page.getByText(marker)).toBeVisible();
    await expect(page.locator('.gallery-main img')).toHaveAttribute('src', /\/uploads\//);
    await expect(page.getByRole('button', { name: 'Añadir a la cesta' })).toBeEnabled();
  } finally {
    await page.goto(editorUrl);
    await expect(description).toBeVisible();
    await expect(description).toHaveValue(`${originalDescription} ${marker}`);
    await expect(price).toHaveValue('1,50');
    await description.fill(originalDescription);
    await expect(description).toHaveValue(originalDescription);
    await price.fill(originalPrice);
    await expect(price).toHaveValue(originalPrice);
    await imageUrl.fill(originalImageUrl);
    await expect(imageUrl).toHaveValue(originalImageUrl);
    const restoredProduct = page.waitForResponse(
      (response) => response.url().includes('/api/admin/products/') && response.request().method() === 'PATCH',
    );
    await page.getByRole('button', { name: 'Guardar' }).click();
    const restoredResponse = await restoredProduct;
    expect(restoredResponse.status()).toBe(200);
    const restored = await restoredResponse.json();
    expect(restored.description).toBe(originalDescription);
    expect(restored.priceCents).toBe(0);
    await expect(page.getByText('Cambios guardados.')).toBeVisible();
  }

  await page.goto('/productos/bombon-merengue-cafe');
  await expect(page.getByText(marker)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Precio próximamente' })).toBeDisabled();
});

test('header and category menus open as dropdowns', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'Screenshots are taken once at 1280 and 390');
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const folder = viewport.width === 1280 ? 'desktop' : 'mobile';
    await page.goto('/');
    const menu = page.getByRole('button', { name: /menú/i });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden();
    await expectFullyInViewport(cartLink(page), page);
    if (viewport.width === 1280 || viewport.width === 390) {
      mkdirSync(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, `dropdown_home_${folder}_closed.png`) });
    }
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Tienda' })).toBeVisible();
    await expectFullyInViewport(cartLink(page), page);
    await page.screenshot({ path: path.join(screenshotDir, `dropdown_home_${folder}_open.png`) });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden();

    await page.goto('/productos');
    const categories = page.getByRole('button', { name: /Categoría/ });
    await expect(categories).toHaveAttribute('aria-expanded', 'false');
    await page.screenshot({ path: path.join(screenshotDir, `dropdown_products_${folder}_closed.png`) });
    await categories.click();
    await expect(page.getByRole('link', { name: 'Bombones', exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(screenshotDir, `dropdown_products_${folder}_open.png`) });
    await page.getByRole('heading', { name: 'Cajas de bombones' }).click();
    await expect(page.getByRole('link', { name: 'Bombones', exact: true })).toBeHidden();
  }
});

test('cart stays in the header at 320px and the menu opens beside it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const cart = cartLink(page);
  await expect(cart).toHaveAttribute('data-cart-ready', 'true');
  await expectFullyInViewport(cart, page);
  await expectFullyInViewport(page.getByRole('button', { name: 'Abrir menú' }), page);

  const brand = page.locator('header .brand');
  const brandBox = await brand.boundingBox();
  const cartBox = await cart.boundingBox();
  expect(brandBox!.x + brandBox!.width).toBeLessThanOrEqual(cartBox!.x + 1);

  const nav = page.getByRole('navigation', { name: 'Principal' });
  await expect(nav).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await expect(nav.getByRole('link', { name: 'Tienda' })).toBeVisible();
  await expectFullyInViewport(cart, page);
  await nav.getByRole('link', { name: 'Tienda' }).click();
  await expect(page).toHaveURL(/\/productos$/);
  await expect(nav).toBeHidden();
});

test('adding a product updates the cart count and checkout lists payment methods', async ({ page }, testInfo) => {
  await page.goto('/');
  const cart = cartLink(page);
  await expect(cart).toHaveAttribute('data-cart-ready', 'true');
  await expect(cart.locator('.badge')).toHaveText('0');

  const toggle = page.getByRole('button', { name: 'Abrir menú' });
  if (await toggle.isVisible()) {
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden();
  } else {
    await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Inicio' })).toBeVisible();
    await expect(toggle).toBeHidden();
  }

  await addFirstInStockProduct(page);
  if (testInfo.project.name === 'chromium-desktop' || testInfo.project.name === 'chromium-mobile') {
    mkdirSync(screenshotDir, { recursive: true });
    await page.locator('h1').scrollIntoViewIfNeeded();
    const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
    const viewport = testInfo.project.name.endsWith('mobile') ? 'mobile' : 'desktop';
    await page.screenshot({ path: path.join(screenshotDir, `${prefix}product_${viewport}.png`) });
  }
  await expect(cart).toHaveAttribute('aria-label', /1 artículo/);
  await expect(cart.locator('.badge')).toHaveText('1');
  await expectFullyInViewport(cart, page);

  const shot = shotProjects[testInfo.project.name];
  if (shot) {
    mkdirSync(screenshotDir, { recursive: true });
    const prefix = process.env.PLAYWRIGHT_BASE_URL ? 'live_' : 'local_';
    await page.locator('header.site-header').screenshot({ path: path.join(screenshotDir, `${prefix}${shot}`) });
  }

  await cart.click();
  await expect(page).toHaveURL(/\/carrito$/);
  await expect(page.getByRole('heading', { name: 'Tu cesta' })).toBeVisible();
  await expect(page.locator('.cart-item')).toHaveCount(1);
  await page.getByRole('link', { name: 'Ir a pagar' }).click();

  await expect(page).toHaveURL(/\/pago$/);
  await expect(page.getByRole('heading', { name: 'Datos y pago' })).toBeVisible();
  const bizum = page.getByRole('radio', { name: /Bizum/ });
  const transfer = page.getByRole('radio', { name: /Transferencia bancaria/ });
  const card = page.getByRole('radio', { name: /Tarjeta de crédito/ });
  await expect(bizum).toBeVisible();
  await expect(transfer).toBeVisible();
  await expect(card).toBeVisible();
  await bizum.check();
  await expect(page.getByLabel('Teléfono para Bizum')).toBeVisible();
  await transfer.check();
  await expect(page.locator('.iban-box').getByText('IBAN', { exact: true })).toBeVisible();
  await card.check();
  await expect(page.locator('.secure-box').getByText(/Pago seguro/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar pedido' })).toBeVisible();
});

test('plus and minus put the chosen quantity in the cart and recompute the total', async ({ page }) => {
  const held: Array<() => void> = [];
  let blockQuotes = false;
  await page.route('**/api/cart/quote', async (route) => {
    if (blockQuotes) await new Promise<void>((resolve) => held.push(resolve));
    await route.continue();
  });

  const cart = cartLink(page);
  await page.goto('/productos/mini-2-chocolates');
  await expect(cart).toHaveAttribute('data-cart-ready', 'true');
  const buy = page.locator('.buy-row');
  await buy.getByRole('button', { name: 'Añadir uno' }).click();
  await buy.getByRole('button', { name: 'Quitar uno' }).click();
  await expect(buy.getByLabel('Unidades')).toHaveValue('0');
  await expect(cart.locator('.badge')).toHaveText('0');
  await buy.getByRole('button', { name: 'Añadir uno' }).click();
  await buy.getByRole('button', { name: 'Añadir uno' }).click();
  await expect(buy.getByLabel('Unidades')).toHaveValue('2');
  await expect(cart.locator('.badge')).toHaveText('2');

  await page.getByRole('link', { name: 'Ver el catálogo' }).click();
  await expect(page).toHaveURL(/\/productos$/);
  const grand = page.locator('.product-card').filter({ has: page.getByRole('heading', { name: /Grand/ }) });
  await grand.getByRole('button', { name: 'Añadir uno' }).click();
  await expect(grand.getByLabel('Unidades')).toHaveValue('1');
  await expect(cart.locator('.badge')).toHaveText('3');

  await cart.click();
  await expect(page.getByRole('heading', { name: 'Tu cesta' })).toBeVisible();
  const miniLine = page.locator('.cart-item').filter({ hasText: 'Mini' });
  const grandLine = page.locator('.cart-item').filter({ hasText: 'Grand' });
  await expect(miniLine.getByLabel('Unidades')).toHaveValue('2');
  await expect(miniLine.locator('.line-price')).toHaveText(/17,00/);
  await expect(grandLine.locator('.line-price')).toHaveText(/84,00/);
  await expect(page.locator('.summary .total')).toHaveText(/101,00/);

  blockQuotes = true;
  try {
    await grandLine.getByRole('button', { name: 'Añadir uno' }).click();
    await grandLine.getByRole('button', { name: 'Añadir uno' }).click();
    await expect(grandLine.getByLabel('Unidades')).toHaveValue('3');
    await expect(grandLine.locator('.line-price')).toHaveText(/252,00/);
    await expect(page.locator('.summary .total')).toHaveText(/269,00/);
    await expect(cart.locator('.badge')).toHaveText('5');
    await miniLine.getByRole('button', { name: 'Quitar uno' }).click();
    await expect(miniLine.getByLabel('Unidades')).toHaveValue('1');
    await expect(miniLine.locator('.line-price')).toHaveText(/8,50/);
    await expect(page.locator('.summary .total')).toHaveText(/260,50/);
    await expect(cart.locator('.badge')).toHaveText('4');
  } finally {
    blockQuotes = false;
    held.splice(0).forEach((release) => release());
  }
});

test('unpriced bonbons stay out of the cart when plus or minus is used', async ({ page }) => {
  const cart = cartLink(page);
  await page.goto('/productos?categoria=bombones');
  await expect(cart).toHaveAttribute('data-cart-ready', 'true');
  const card = page.locator('.product-card').filter({ has: page.getByRole('heading', { name: 'Baileys', exact: true }) });
  await expect(card.getByText('Compra individual no disponible en línea')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Añadir uno' })).toHaveCount(0);
  await expect(card.getByRole('button', { name: 'Quitar uno' })).toHaveCount(0);
  await expect(cart.locator('.badge')).toHaveText('0');

  await page.goto('/productos/bombon-baileys');
  const buy = page.locator('.buy-row');
  await expect(buy.getByRole('button', { name: 'Precio próximamente' })).toBeDisabled();
  await expect(buy.getByRole('button', { name: 'Añadir uno' })).toHaveCount(0);
  await expect(buy.getByRole('button', { name: 'Quitar uno' })).toHaveCount(0);
  await expect(cart.locator('.badge')).toHaveText('0');
});
