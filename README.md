# Behnoush

Tienda web de **Behnoush**, un obrador pequeño de chocolate en Santa Cruz de Tenerife. La cocina se ve desde la calle, a través del cristal. La interfaz de la tienda está en español. Los textos fijos de la interfaz viven en `apps/web/src/messages/es.json` para poder añadir otro idioma después. Los productos, precios, fotos, categorías, stock, textos de la portada y los datos de contacto salen de la base de datos y se editan en el panel de administración.

El catálogo inicial es **dato de ejemplo**. La tienda lo marca con un aviso que también se puede borrar desde administración.

## Repositorio

Repositorio: https://github.com/miknesneroes73-coder/Behnoush/tree/dao-version-behnoush

```bash
git clone https://github.com/miknesneroes73-coder/Behnoush.git
cd Behnoush
git checkout dao-version-behnoush
```

## Arranque local

Hace falta Node.js 20 o superior. Desde la raíz del repositorio:

```bash
./start.sh
```

Ese comando crea `.env` si no existe, instala las dependencias y arranca la API y la web. Equivale a:

```bash
cp .env.example .env
pnpm install
pnpm dev
```

- Tienda: http://127.0.0.1:4317
- API: http://127.0.0.1:4318/api/health

En desarrollo son dos procesos. Para probar o publicar en **un solo puerto**:

```bash
./start-prod.sh
```

Eso instala, sincroniza la base, construye la web y la API, y arranca NestJS en `PORT` (4317 si no dices otra). La misma dirección sirve la tienda, `/api/*` y `/uploads/*`. Detrás de HTTPS pon `COOKIE_SECURE=auto` (o `true`) y `trust proxy` ya está activo.

```bash
PORT=8080 ./start-prod.sh
```

La base por defecto es SQLite, en `apps/api/data/behonush.db`.

Con Docker, desde la raíz:

```bash
cp .env.example .env
docker compose up --build
```

## Cuentas y roles

Las contraseñas se guardan con bcrypt. Hay dos zonas distintas: el panel y la cuenta de cliente.

El panel tiene dos roles:

- **ADMIN**: usuarios, textos de la tienda, datos de pago y cambios de estado de un pedido, además del catálogo.
- **STAFF** (personal): productos, categorías, consulta de pedidos y mensajes. No cobra pedidos, no edita textos ni gestiona usuarios.

La semilla crea la cuenta inicial con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`, con rol ADMIN. Si el usuario ya existe, volver a sembrar no cambia la contraseña.

Fuera de producción también crea cuentas ficticias `@example.com`. En producción no se crean salvo `SEED_DEMO_USERS=true`, porque estas contraseñas son públicas. Son solo de demostración:

| Correo | Contraseña | Rol |
| --- | --- | --- |
| `admin@behonush.test` | `Behonush-demo-8246` en el `.env` de ejemplo | ADMIN inicial |
| `admin.taller@example.com` | `Taller-Admin-8246` | ADMIN |
| `admin.mostrador@example.com` | `Mostrador-Admin-8246` | ADMIN |
| `staff.taller@example.com` | `Taller-Staff-8246` | STAFF |
| `staff.mostrador@example.com` | `Mostrador-Staff-8246` | STAFF |
| `ana.cliente@example.com` | `Ana-Cliente-8246` | Cliente |
| `luis.cliente@example.com` | `Luis-Cliente-8246` | Cliente |

Panel: http://127.0.0.1:4317/admin/login  
Cuenta de cliente: http://127.0.0.1:4317/cuenta

Cambia la cuenta inicial antes de publicar la tienda. No uses estas contraseñas de ejemplo en un servicio público.

En el panel se puede:

- crear, editar y borrar productos y categorías (ADMIN y personal)
- ver pedidos y mensajes (ADMIN y personal)
- editar textos, imágenes de portada, horario, contacto y marcar un pago (solo ADMIN)
- crear cuentas, cambiar roles y desactivar usuarios (solo ADMIN)

Los cambios se ven en la tienda al recargar: las páginas leen la base de datos en cada visita.

## Pagos

Hay tres métodos. Ninguno guarda datos de tarjeta.

1. **Bizum**, por Redsys.
2. **Tarjeta**, por Stripe Checkout si hay clave de Stripe; si no, por Redsys si hay claves de Redsys.
3. **Transferencia**. Muestra el IBAN y usa el número de pedido como referencia. El pedido se queda en `pendiente de pago` hasta que administración lo marca como pagado.

Sin claves, Bizum y tarjeta entran en **modo demostración**. La pantalla lo dice con claridad y permite simular un pago aceptado o rechazado. La transferencia no necesita claves: usa el IBAN guardado en los textos del sitio (el de ejemplo no es una cuenta real).

El modo de demostración solo está disponible fuera de producción. En `NODE_ENV=production`, Bizum o tarjeta sin pasarela configurada aparecen como no disponibles y la API rechaza tanto el inicio como la finalización de pagos simulados. La transferencia sigue disponible.

### Stripe real, en pruebas

En `.env`:

```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Reinicia la API. El webhook es `POST /api/payments/stripe/webhook`. En local, Stripe no llega a `localhost` sin un túnel. Al volver de Checkout, la tienda también consulta la sesión en el servidor y actualiza el pedido si está pagada.

### Redsys real, en pruebas

```bash
REDSYS_MERCHANT_CODE=...
REDSYS_TERMINAL=001
REDSYS_SECRET_KEY=...
REDSYS_ENV=test
PUBLIC_API_URL=https://tu-dominio-publico
WEB_ORIGIN=https://tu-tienda
```

Bizum envía `DS_MERCHANT_PAYMETHODS=z`. La tarjeta por Redsys usa `C`. La notificación es `POST /api/payments/redsys/notify` y tiene que ser una URL pública. `REDSYS_ENV=live` apunta al entorno real; déjalo en `test` hasta el paso a producción.

## Variables de entorno

Están documentadas en `.env.example`. Las importantes:

| Variable | Uso |
| --- | --- |
| `DB_PROVIDER` | `sqlite` o `postgresql` |
| `DATABASE_URL` | Ruta del archivo SQLite o URL de Postgres |
| `SESSION_SECRET` | Firma de la sesión de administración |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Única cuenta inicial |
| `COOKIE_SECURE` | `true` solo con HTTPS |
| `WEB_ORIGIN` | Origen público de la tienda |
| `PUBLIC_API_URL` | URL pública de la API, para la notificación de Redsys |
| `API_INTERNAL_URL` | URL interna que usa Next para hablar con la API |
| `STRIPE_*` / `REDSYS_*` | Vacías = modo demostración |
| `CONTENT_LOCALES` | Hoy `es`. El modelo ya guarda `locale` por texto y por producto |

No subas `.env` al repositorio.

## PostgreSQL

1. `DB_PROVIDER=postgresql`
2. `DATABASE_URL=postgresql://behonush:behonush@localhost:5432/behonush?schema=public`
3. Arranca Postgres. Con Docker: `docker compose --profile postgres up -d postgres`
4. `pnpm db:push && pnpm seed`

`pnpm db:push` copia el esquema y cambia el proveedor antes de sincronizar. SQLite y Postgres comparten los mismos modelos (sin enums). Los archivos de SQLite no se migran solos: es una base nueva y la semilla vuelve a cargar los ejemplos si está vacía.

Dentro de Compose, para la API:

```bash
DB_PROVIDER=postgresql
DATABASE_URL=postgresql://behonush:behonush@postgres:5432/behonush?schema=public
docker compose --profile postgres up --build
```

## Pruebas

Desde la raíz:

```bash
pnpm test
```

Cubren los totales del carrito, la creación del pedido con el precio de la base de datos, el paso de pendiente a pagado o rechazado, la reserva y la devolución de stock, la transferencia hasta que administración la cobra, el acceso de administración, el CSRF y el límite de intentos.

## Despliegue

Opciones con capa gratuita o muy barata:

- **Tienda (Next.js):** [Vercel](https://vercel.com) o [Netlify](https://www.netlify.com). Define `API_INTERNAL_URL` con la URL pública de la API antes de construir, porque las reescrituras `/api` y `/uploads` quedan fijadas en el build.
- **API (NestJS):** [Render](https://render.com), [Fly.io](https://fly.io) o [Railway](https://railway.com). El plan gratuito de Render se duerme; el primero que entra espera a que despierte.
- **Postgres gratuito:** [Neon](https://neon.tech) o [Supabase](https://supabase.com). Pon su URL en `DATABASE_URL` y `DB_PROVIDER=postgresql`.
- **Render (plan gratuito, un solo servicio Node):** el archivo `render.yaml` ya define el servicio. Comandos:
  - Build: `corepack enable && corepack prepare pnpm@9.15.9 --activate && pnpm install --frozen-lockfile && pnpm build`
  - Start: `pnpm render:start`
  - Health check: `/api/health`
  - Login de administración: `/admin/login`
  - Variables: `NODE_ENV=production`, `SERVE_WEB=true`, `COOKIE_SECURE=auto`, `DB_PROVIDER=sqlite`, `ADMIN_EMAIL=admin@behonush.test`, y `ADMIN_PASSWORD` y `SESSION_SECRET` propios (no uses los del `.env.example`: el repositorio es público y el arranque en Render los rechaza). `PORT` lo pone Render. Si no defines `WEB_ORIGIN`, se usa `RENDER_EXTERNAL_URL`.
  - Al arrancar, si la base SQLite está vacía, se crean el esquema, el administrador y los datos de ejemplo. Si ya hay datos, no se pisan. En el plan gratuito el disco se vacía en cada deploy, así que la semilla vuelve a correr.
- **Railway o un VPS:** los mismos comandos de build y `pnpm render:start`. **Vercel** solo encaja para la web; la API y las fotos necesitan este servicio Node.
- **Stripe y Redsys** necesitan una URL pública HTTPS. `COOKIE_SECURE=true` en ese caso.

La subida de fotos se guarda en el disco de la API (`apps/api/uploads`). En un hosting sin disco persistente hay que montar un volumen o cambiar ese directorio con `UPLOAD_DIR`.

## Estructura

- `apps/api`: NestJS, Prisma, pedidos y pagos
- `apps/web`: Next.js, tienda y panel
- `apps/api/src/messages` no existe: los textos de interfaz están en `apps/web/src/messages/es.json`
- `apps/api/prisma/schema.prisma`: modelos. El proveedor activo se genera en `prisma/.schema.active.prisma`

Para añadir danés u otro idioma de interfaz: crea `apps/web/src/messages/da.json` con las mismas claves y registra el catálogo en `apps/web/src/lib/i18n.ts`. Los textos editables ya tienen columna `locale`; el panel de hoy escribe `es`.

## Documentación en danés

La misma guía está en [README.da.md](README.da.md).

## Entrega TFM

La documentación académica y técnica consolidada está en [`docs/tfm/`](docs/tfm/README.md): memoria PDF y fuente editable, guía de implementación, referencia del API, plan y resultado de pruebas, análisis de brechas y guion para el vídeo de demostración.
