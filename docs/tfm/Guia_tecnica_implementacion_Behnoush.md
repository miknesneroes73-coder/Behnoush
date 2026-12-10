# Guía técnica, de desarrollo e implementación

## 1. Alcance y versión documentada

Esta guía describe el repositorio público [miknesneroes73-coder/Behnoush](https://github.com/miknesneroes73-coder/Behnoush) en el commit `a590ebfcd27cd358d60ba7cf7c5adc6ed4ea58ad`, inspeccionado el 7 de diciembre de 2026. La guía se basa en los README, manifiestos, scripts y código presentes. No acredita que se haya ejecutado una instalación limpia o un despliegue.

El proyecto es un workspace pnpm con dos aplicaciones:

- `apps/web`: Next.js y React; tienda pública, cesta, pago y panel de administración.
- `apps/api`: NestJS; API, módulos de negocio, autenticación, pagos y persistencia Prisma.
- `apps/api/prisma`: esquema y semilla de datos.
- `e2e`: pruebas Playwright de navegador.

## 2. Requisitos previos

- Node.js 20 o superior (el manifiesto de Render declara Node 22).
- Corepack y pnpm 9.15.9, fijado en el manifiesto raíz.
- SQLite por defecto; PostgreSQL opcional si se elige `DB_PROVIDER=postgresql`.

## 3. Arranque local de desarrollo

Desde la raíz del repositorio:

```bash
./start.sh
```

El script activa pnpm si no está disponible, crea `.env` desde `.env.example` si falta, instala paquetes y ejecuta `pnpm dev`. En desarrollo la web y la API son procesos separados; el README asigna la tienda a `http://127.0.0.1:4317` y la comprobación de salud de la API a `http://127.0.0.1:4318/api/health`.

El script `pnpm dev` sincroniza el esquema, ejecuta la semilla y levanta ambos workspaces. La base SQLite por defecto se guarda en `apps/api/data/behonush.db`. La copia preparada crea la carpeta y un archivo SQLite vacío antes de ejecutar `prisma db push`, de forma que una instalación limpia no dependa de que la base exista previamente.

## 4. Configuración

Copiar `.env.example` a `.env` es el punto de partida documentado. Antes de exponer la aplicación, sustituir los valores de ejemplo y mantener `.env` fuera de Git.

| Variable | Propósito observado |
|---|---|
| `DB_PROVIDER` | `sqlite` o `postgresql`; por defecto SQLite. |
| `DATABASE_URL` | Ruta/URL de conexión. |
| `SESSION_SECRET` | Clave de firma/configuración de sesiones; usar un valor aleatorio privado. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Única cuenta inicial de administración; contraseña de al menos 8 caracteres. |
| `COOKIE_SECURE` | `true`, `false` o `auto`; usar cookie segura con HTTPS. |
| `WEB_ORIGIN`, `PUBLIC_API_URL`, `API_INTERNAL_URL` | Orígenes usados por tienda, API y reescrituras. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Credenciales Stripe; si no existen, se puede usar Redsys si está configurado. Sin pasarela real, tarjeta/Bizum se muestran como no disponibles en la copia preparada. |
| `REDSYS_MERCHANT_CODE`, `REDSYS_TERMINAL`, `REDSYS_SECRET_KEY`, `REDSYS_ENV` | Credenciales y entorno de Redsys (`test` o `live`). |
| `UPLOAD_DIR` | Directorio de imágenes cargadas; por defecto se resuelve en la API. |
| `LOGIN_THROTTLE_LIMIT`, `LOGIN_THROTTLE_TTL_MS` | Límite del inicio de sesión. |
| `CONTACT_THROTTLE_LIMIT`, `CONTACT_THROTTLE_TTL_MS` | Límite del formulario público. |
| `CONTENT_LOCALES`, `DEFAULT_LOCALE` | Idiomas del contenido; el repo configura español (`es`). |

No copiar contraseñas, IBAN de ejemplo, claves privadas ni secretos incluidos en archivos de muestra a un entorno real. La contraseña del `.env.example` es pública por definición. El README advierte que debe cambiarse; `scripts/render-start.mjs` también la rechaza al detectar Render.

## 5. Persistencia y datos de ejemplo

El esquema canónico está en `apps/api/prisma/schema.prisma`. Declara SQLite y modela usuarios/sesiones administrativas, categorías y traducciones, productos, contenido, pedidos y líneas, eventos de pago, contador de pedidos y mensajes.

Para usar PostgreSQL, el README indica:

1. Definir `DB_PROVIDER=postgresql`.
2. Configurar `DATABASE_URL` con una URL de PostgreSQL.
3. Levantar el servidor Postgres.
4. Ejecutar `pnpm db:push` y `pnpm seed`.

`apps/api/prisma/seed.ts` crea la cuenta administrativa inicial si aún no existe y carga ejemplos de catálogo, contenido e imágenes. El catálogo inicial se marca como ejemplo. La semilla no cambia la contraseña de una cuenta existente. El arranque sigue usando `prisma db push`. No hay migraciones incrementales en `prisma/migrations`. La DDL versionada del mismo esquema está en `apps/api/prisma/sql/001_schema_sqlite.sql` y `001_schema_postgresql.sql`; esos archivos no se ejecutan solos. El modo de regenerarlos está en `apps/api/prisma/sql/README.md`.

## 6. Pruebas existentes y estado de ejecución

El script raíz `pnpm test` ejecuta la preparación de Prisma, pruebas Jest y pruebas API basadas en Supertest. El script `pnpm e2e` prepara y ejecuta Playwright, incluyendo Chromium, Firefox y WebKit.

Cobertura declarada por los archivos:

- Unitarias: conversión y cálculo monetario (`money.spec.ts`), transiciones de pago y stock (`payment-status.spec.ts` y `payment-state.service.spec.ts`), firma y respuesta Redsys (`redsys.spec.ts`), presupuesto de cesta (`products.service.spec.ts`), creación de pedido (`orders.service.spec.ts`), sesión y CSRF (`auth.service.spec.ts`) y salvaguardas de pago simulado (`payments.service.spec.ts`).
- Persistencia: `apps/api/test/dao.e2e-spec.ts` ejercita `AdminDao`, `CatalogDao`, `OrderDao`, `SiteContentDao` y `ContactMessageDao` contra SQLite.
- API: totales y precios autoritativos, rechazo de precio manipulado, pedido y reserva de stock, devolución de stock, transferencia pendiente, acceso administrativo, CSRF, mensajes, edición de contenido/imágenes y limitación de intentos (`apps/api/test/shop.e2e-spec.ts`).
- Navegador: carga de páginas, catálogo, detalle, edición administrativa, navegación desplegable, anchura de 320 px, cesta y opciones de pago (`e2e/tests/shop.spec.ts`).

El 10 de diciembre de 2026, `pnpm test` dejó 31 tests unitarios y 12 de integración en verde. En Chromium pasaron 14 casos entre escritorio y móvil; dos se omitieron por configuración del test. No se ejecutaron Firefox ni WebKit. Véase `docs/tfm/resultado-de-ejecucion.md`.

## 7. Ejecución mediante Docker Compose

El archivo `docker-compose.yml` define servicios `api`, `web` y un servicio Postgres opcional en el perfil `postgres`. El `docker-entrypoint.sh` preparado crea el archivo SQLite si aún no existe antes de sincronizar el esquema. El README documenta:

```bash
cp .env.example .env
docker compose up --build
```

Para activar Postgres, se usa el perfil documentado `postgres` y se configura `DB_PROVIDER`/`DATABASE_URL` según el host del servicio dentro de Compose. El Compose define volúmenes para datos, cargas y Postgres.

Los valores predeterminados del Compose son de demostración. No se debe publicar el servicio con esos valores sin sustituirlos por credenciales privadas y revisar el modo de pago.

## 8. Ejecución de producción en un solo puerto

El README describe `./start-prod.sh` para instalar dependencias, construir web y API, sincronizar la base y ejecutar el script de arranque. La API puede servir la web compilada cuando `SERVE_WEB=true`; el puerto se define por `PORT` (4317 por defecto en el script Render). La comprobación de salud documentada es `/api/health`.

Con HTTPS, configurar `COOKIE_SECURE=auto` o `true`, y definir correctamente los orígenes públicos. Las cargas se almacenan localmente en `apps/api/uploads` salvo que `UPLOAD_DIR` apunte a otro lugar.

## 9. Despliegue documentado en Render

`render.yaml` describe un servicio web Node con comandos build/start y health check. `scripts/render-start.mjs` prepara directorios, resuelve valores derivados de `RENDER_EXTERNAL_URL`, sincroniza la base, siembra los ejemplos y arranca el servidor.

Variables que el manifiesto deja para configuración privada incluyen `ADMIN_PASSWORD`, `SESSION_SECRET` y `WEB_ORIGIN`. Las claves Stripe/Redsys y la selección de proveedor deben añadirse según el entorno real.

El 10 de diciembre de 2026 se consultó `https://behonush.onrender.com`. `/api/health` respondió 200 tras el arranque en frío. El catálogo, las categorías y los textos públicos respondieron 200. Bizum y tarjeta figuraban como no disponibles y la transferencia como disponible. `/api/admin/me` y `/api/admin/products` respondieron 401 sin sesión. Ese despliegue corresponde al commit publicado de `dao-version-behnoush` (`a83b270`), anterior a los cambios de esta rama.

`render.yaml` declara ahora una base PostgreSQL (`behonush-db`, plan `basic-256mb`) y conecta `DATABASE_URL` con `fromDatabase`. Ese blueprint no se ha sincronizado con el servicio en marcha: hacerlo crearía la base y cambiaría el despliegue. Las imágenes de producto siguen en disco local y no entran en Postgres.

Con `SERVE_WEB=true`, `scripts/render-start.mjs` y `scripts/e2e-server.mjs` fijan `API_INTERNAL_URL` al mismo puerto del proceso. Si se dejara el valor de desarrollo (`http://127.0.0.1:4318`), las páginas generadas en el servidor no encontrarían la API.

## 10. Pagos

- Transferencia: entrega instrucciones guardadas en el contenido del sitio; la administración marca el pago como realizado.
- Bizum: Redsys cuando hay credenciales; de lo contrario no disponible en la copia preparada.
- Tarjeta: Stripe Checkout si hay clave Stripe; de lo contrario Redsys si está configurado; sin pasarela, no disponible en la copia preparada.
- Stripe: webhook `POST /api/payments/stripe/webhook` y confirmación de sesión en servidor.
- Redsys: notificación `POST /api/payments/redsys/notify`, con validación de firma en el servicio.

El README indica que la aplicación no guarda datos de tarjeta. Para un entorno real, configurar callbacks públicos HTTPS y probarlos primero en los entornos de prueba de las pasarelas.

**Salvaguarda añadida en la copia preparada:** `POST /api/payments/mock/complete` se deniega en `NODE_ENV=production`. Si no hay credenciales de Stripe/Redsys, el API devuelve esos métodos como no disponibles y no inicia un pago mock; la transferencia sigue habilitada. La interfaz desactiva Bizum/tarjeta cuando el API las marca como no disponibles. En desarrollo/pruebas la simulación permite demostrar el flujo sin cobrar. Los cambios forman parte de la versión DAO del repositorio.

## 11. Referencia de módulos y rutas

| Módulo | Código | Responsabilidad |
|---|---|---|
| Autenticación | `apps/api/src/auth` | Login, sesión administrativa, guards y CSRF. |
| Productos | `apps/api/src/products` | Catálogo y operaciones de administración. |
| Contenido | `apps/api/src/content` | Textos e imágenes configurables del sitio. |
| Pedidos | `apps/api/src/orders` | Creación, consulta, actualización y estado del pedido. |
| Pagos | `apps/api/src/payments` | Modo mock, Stripe, Redsys y transferencia. |
| Contacto | `apps/api/src/contact` | Recepción de mensajes y lectura en administración. |
| DAO de persistencia | `apps/api/src/prisma/dao/data-access.dao.ts` | `AdminDao`, `CatalogDao`, `SiteContentDao`, `OrderDao` y `ContactMessageDao` encapsulan consultas y escrituras Prisma por área funcional. |
| Infraestructura de persistencia | `apps/api/src/prisma` y `apps/api/prisma` | Cliente Prisma, módulo de inyección, esquema y semilla. |
| Tienda y panel | `apps/web/src/app`, `apps/web/src/components` | Rutas y componentes de interfaz. |

## 12. Límites y puntos de mantenimiento

- La aplicación inicializa una cuenta administrativa única; no hay un sistema de roles diferenciados en el esquema observado.
- La interfaz editable configura `es` como idioma actual aunque los modelos soportan traducciones.
- Hay referencia de API en `docs/tfm/api-reference.md` y comentarios TSDoc en los DAO, servicios, guardas, controladores y funciones de dominio críticas. No hay especificación OpenAPI/Swagger generada. La interfaz Next.js no está comentada método a método.
- Deben conservarse secretos fuera del repositorio y elegir almacenamiento durable antes de desplegar.
- La memoria y guía describen el código revisado; cualquier actualización posterior del repositorio requiere volver a verificar versión, comandos y configuración.
