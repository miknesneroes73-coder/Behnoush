# Resultado de ejecución de pruebas

Actualización del 10 de diciembre de 2026, después de añadir roles: `pnpm test` dejó **10 suites y 37 tests unitarios** y **3 suites y 15 tests de integración** en verde, incluidos `roles.spec.ts`, `users.service.spec.ts` y `roles.e2e-spec.ts`. Playwright Chromium de escritorio y móvil: **14 pasaron y 2 se omitieron**. Firefox y WebKit no se ejecutaron. El vídeo `docs/tfm/demo-behnoush.mp4` dura 2 minutos y 19 segundos y pesa 1,6 MB.

# Registro anterior de la misma fecha

**Proyecto:** Behnoush Chocolatería  
**Fecha de esta ejecución:** 10 de diciembre de 2026  
**Base:** rama `dao-version-behnoush`, commit `a83b270ba5b26b60918a3ca43d627f193f271816`, más los cambios locales de comentarios, pruebas, DDL y origen interno de la API.  
**Entorno:** Node.js 22.23.5, pnpm 9.15.9, Prisma 6.19.3, Playwright 1.49.1 (Chromium 131.0.6778.33), Linux.

Un registro anterior, del 9 de diciembre de 2026 en macOS, hablaba de 14 tests unitarios, 8 de integración y 10 de Chromium. Esa pasada no se ha repetido. Los números de este documento son los de la ejecución del 10 de diciembre, sobre una suite más amplia.

## Comandos

Desde la raíz del repositorio:

```bash
pnpm test
```

Eso prepara Prisma y ejecuta Jest en `apps/api`: primero `src/**/*.spec.ts` y después `test/*.e2e-spec.ts`.

Después, con las dependencias de `e2e/` instaladas y solo Chromium:

```bash
cd e2e
pnpm exec playwright test --project=chromium-desktop --project=chromium-mobile
```

El servidor de esas pruebas lo arranca Playwright con `scripts/e2e-server.mjs` en el puerto 4321. No se lanzaron los proyectos Firefox ni WebKit.

Compilación, también desde la raíz, con resultado correcto:

```bash
pnpm --filter @behonush/api build
pnpm --filter @behonush/web build
```

`nest build` terminó sin error. `next build` (Next.js 15.5.29) compiló, comprobó tipos y generó las páginas.

## Resultado

- **Pruebas unitarias:** 8 suites, 31 tests pasaron. Además de dinero, estados de pago, Redsys y las salvaguardas de producción, cubren el presupuesto de cesta, la creación de pedido, la sesión y el CSRF, y las transiciones de stock en `PaymentStateService`.
- **Pruebas de integración:** 2 suites, 12 tests pasaron. `shop.e2e-spec.ts` mantiene los 8 casos de precio, inventario, pagos de prueba, transferencia, autenticación, CSRF, contacto e imágenes. `dao.e2e-spec.ts` añade 4 casos de `AdminDao`, `CatalogDao`, `OrderDao`, `SiteContentDao` y `ContactMessageDao` sobre SQLite.
- **Playwright:** 14 tests de Chromium pasaron (escritorio y móvil). 2 se omitieron porque el archivo los reserva al escritorio: la edición administrativa y la captura de menús. Se recorrieron portada, catálogo, bombones sin precio, contacto, acceso y edición administrativos, cesta, checkout y una anchura de 320 px.
- **Cobertura:** no se generó informe de cobertura.

## Arranque local en un solo puerto

Con `SERVE_WEB=true` y el `.env` de ejemplo, las páginas respondían 500 porque Next buscaba la API en el puerto 4318. `scripts/render-start.mjs` y `scripts/e2e-server.mjs` pasan a usar el puerto del propio proceso. Tras ese cambio, en `http://127.0.0.1:4317` y `NODE_ENV=production`:

- `/`, `/productos`, `/contacto`, `/carrito` y `/admin/login` respondieron 200.
- El presupuesto y un pedido de transferencia usaron el precio de la base. Un campo `priceCents` enviado por el cliente fue rechazado.
- `POST /api/payments/mock/complete` respondió 403.
- Sin sesión, `/api/admin/orders` respondió 401. Con la cuenta de semilla se marcó el pedido como pagado; sin CSRF, el siguiente cambio respondió 403.
- El formulario de contacto quedó visible para la sesión de administración.
- Bizum y tarjeta figuraban como no disponibles; la transferencia, como disponible.

Esta pasada manual no sustituye a las suites. La contraseña usada es la de demostración del `.env.example` y no debe publicarse.

## Despliegue consultado

`https://behonush.onrender.com/api/health` respondió 200 (`{"ok":true,"service":"behonush-api"}`) después de un arranque en frío. También respondieron productos, categorías, textos y métodos de pago. El panel sin cookie respondió 401. Ese servicio es el commit publicado, igual que `a83b270`, y no incluye los cambios locales de esta rama. No se comprobó el disco después de un nuevo despliegue.
