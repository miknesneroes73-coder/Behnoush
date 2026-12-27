# Trabajo Fin de Máster

## Benush Chocolatería

**Memoria técnica basada en la inspección del repositorio**  
Grupo Atrium - Máster Full Stack Developer  
Autor: Kim Brian Sorensen  
Fecha de revisión técnica: 10 de diciembre de 2026  
Fecha de entrega: 11 de diciembre de 2026  
Repositorio: https://github.com/miknesneroes73-coder/Behnoush/tree/dao-version-behnoush

> **Estado del documento:** memoria de Kim Brian Sorensen, con fecha de entrega 11 de diciembre de 2026. La verificación de API de esta preparación, en Linux con Node.js 22.23.5 y pnpm 9.15.9, dejó 42 tests unitarios (12 suites) y 20 de integración (4 suites) en verde. El detalle de navegador está en el resultado de ejecución. Firefox y WebKit no se ejecutaron. El servicio público `https://behonush.onrender.com` ejecuta la versión DAO actual de la aplicación.

## Resumen

Benush es una aplicación web de comercio electrónico para un obrador de chocolate. El repositorio describe una tienda de productos artesanales con catálogo, cesta, proceso de pedido, alternativas de pago y un área privada de administración. La interfaz pública se desarrolla con Next.js y React; la API se implementa con NestJS y TypeScript. Prisma proporciona el acceso a datos, con SQLite como configuración inicial y PostgreSQL como alternativa documentada.

La aplicación administra productos, categorías, contenido del sitio, pedidos, pagos y mensajes de contacto. Incluye una cuenta administrativa inicial, sesiones protegidas y protección CSRF. Para pagos contempla transferencia bancaria, Redsys y Stripe Checkout. En desarrollo/pruebas permite una simulación sin cobro real; en producción no presenta Bizum/tarjeta como disponibles si falta una pasarela y bloquea la finalización simulada.

El proyecto tiene base técnica suficiente para defender competencias full stack: separación entre aplicación web y API, persistencia relacional, operaciones de comercio, roles de usuario, integración de pagos y pruebas con Jest, Supertest y Playwright. Las compilaciones, 42 tests unitarios, 20 de integración y los recorridos Chromium de esta revisión pasaron. Sigue pendiente una auditoría de accesibilidad. El servicio público `https://behonush.onrender.com` ejecuta la versión DAO actual.

## 1. Contexto y finalidad

El README presenta el proyecto como una tienda web para un pequeño obrador de chocolate en Santa Cruz de Tenerife, con cocina visible desde la calle. Esta descripción se recoge como contexto declarado por el repositorio, no como una afirmación comercial verificada externamente. La aplicación permite mostrar y mantener un catálogo, recibir pedidos y gestionar información desde un panel administrativo.

La necesidad de software que aborda el proyecto es reunir en una sola aplicación la presentación de productos, el cálculo de una cesta, la recogida de datos de pedido y la gestión diaria de catálogo y pedidos. El catálogo incluido al sembrar la base de datos está identificado en la aplicación como ejemplo y puede editarse o eliminarse.

## 2. Objetivos y alcance

### Objetivo general

Desarrollar una aplicación web full stack para publicar un catálogo de chocolatería, tramitar pedidos y ofrecer herramientas de administración protegidas.

### Objetivos funcionales observados

- Consultar productos, categorías y fichas individuales.
- Añadir productos a una cesta y completar los datos del pedido.
- Calcular importes con los precios almacenados en la base de datos.
- Reservar existencias al crear un pedido y devolverlas ante un pago fallido, según la lógica de estado implementada.
- Consultar el estado de un pedido mediante un token público.
- Ofrecer Bizum por Redsys, tarjeta por Stripe Checkout o Redsys y transferencia bancaria. La copia local preparada no ofrece el pago simulado en producción y desactiva Bizum/tarjeta si no hay una pasarela configurada.
- Administrar productos, categorías, imágenes y contenido del sitio.
- Consultar pedidos y mensajes de contacto; marcar manualmente como pagada una transferencia.

### Alcance no demostrado

No hay pasarela de pago real configurada en el código revisado. `https://behonush.onrender.com` ejecuta la versión DAO actual y responde en `/api/health`, catálogo y textos, y niega el panel sin sesión. Las pruebas de esta preparación están en el apartado 9. El vídeo de la aplicación en marcha está en `docs/tfm/demo-behnoush.mp4`.

## 3. Requisitos del sistema

### Requisitos funcionales derivados del código

1. El visitante debe poder explorar el catálogo y las categorías.
2. El cliente debe poder preparar una cesta y enviar un pedido con sus datos de contacto y entrega.
3. El servidor debe obtener precios y existencias desde la base de datos, no confiar en el precio aportado por el navegador.
4. El sistema debe registrar el método y estado de pago y actualizar el pedido a partir de la pasarela o de la administración.
5. El área administrativa debe permitir mantener catálogo, contenido, pedidos y mensajes.
6. El formulario público de contacto debe almacenar mensajes para consulta administrativa.
7. El panel debe distinguir al menos un administrador y un personal con menos permisos.
8. Una reserva de stock sin pagar debe caducar, y un aviso de pago no debe aceptar un importe distinto del pedido.

La palabra «debe» formula el requisito. La tabla dice con qué prueba existente se comprueba y el resultado de la ejecución de esta entrega. Solo figuran pruebas que pasaron.

| Requisito | Cómo se verifica | Resultado |
| --- | --- | --- |
| El visitante debe poder explorar el catálogo | `e2e/tests/shop.spec.ts`, «home, catalogue, contact and admin login load» | pasa |
| El cliente debe poder preparar una cesta y enviar un pedido | `apps/api/test/shop.e2e-spec.ts`, «crea un pedido con el precio de la base de datos y reserva el stock»; `e2e/tests/shop.spec.ts`, «adding a product updates the cart count and checkout lists payment methods» | pasa |
| El servidor debe usar el precio de la base | `apps/api/test/shop.e2e-spec.ts`, «rechaza un precio enviado por el cliente»; `apps/api/src/products/products.service.spec.ts`, «usa el precio guardado y suma líneas distintas» | pasa |
| El sistema debe registrar el pago y rechazar un importe ajeno | `apps/api/test/shop.e2e-spec.ts`, «deja la transferencia pendiente hasta que administración la marca pagada»; `apps/api/test/security.e2e-spec.ts`, «rechaza un aviso Redsys cuyo importe no es el del pedido»; `apps/api/src/payments/payment-amount.spec.ts`, «rechaza un importe o una moneda distintos» | pasa |
| El área administrativa debe mantener catálogo, pedidos y mensajes, con roles | `apps/api/test/roles.e2e-spec.ts`, «deja al personal gestionar el catálogo y le niega usuarios, textos y cobros»; `apps/api/test/shop.e2e-spec.ts`, «guarda el mensaje de contacto y lo muestra en administración» | pasa |
| El contacto debe guardarse y el acceso debe limitarse | `apps/api/test/shop.e2e-spec.ts`, «limita los intentos de acceso y el formulario de contacto»; `apps/api/test/security.e2e-spec.ts`, «no deja que X-Forwarded-For reinicie el límite de acceso» | pasa |
| La reserva impagada debe caducar y la semilla no debe pisar el stock | `apps/api/test/security.e2e-spec.ts`, «libera el stock de una transferencia pendiente demasiado antigua» y «no pisa el stock al volver a sembrar sin SEED_OVERWRITE» | pasa |
| La simulación de pago debe ser explícita | `apps/api/src/payments/payments.service.spec.ts`, «does not advertise a simulation unless PAYMENTS_MOCK is explicit» y «rejects simulated payment completion in production before reading an order» | pasa |
| CORS no debe reflejar un origen desconocido | `apps/api/test/security.e2e-spec.ts`, «no refleja un origen desconocido en CORS» | pasa |

Estas necesidades se deducen de las rutas, servicios, modelos y pantallas presentes.

### Requisitos no funcionales observados o propuestos

- Aplicación web adaptable, con navegación y controles probados por el conjunto Playwright a varios anchos de pantalla.
- Validación de DTOs, límites de peticiones para acceso y contacto, contraseñas con bcrypt, sesiones de administración y protección CSRF.
- Persistencia relacional mediante Prisma sobre SQLite o PostgreSQL.
- Configuración externa mediante variables de entorno.
- Separación entre frontend, API, dominio y acceso a datos.
- **Pendiente de evidenciar:** accesibilidad mediante auditoría, rendimiento, disponibilidad, recuperación de copias, protección de datos y monitorización de producción.

## 4. Tecnologías

| Área | Tecnología observada | Función |
|---|---|---|
| Interfaz | Next.js 15, React 19, TypeScript | Tienda, cesta, pago y panel de administración |
| API | NestJS 11, Node.js, TypeScript | Endpoints y lógica de catálogo, pedidos, autenticación y pagos |
| Persistencia | Prisma 6, SQLite por defecto; PostgreSQL opcional | Esquema relacional y operaciones de base de datos |
| Validación y seguridad | class-validator, bcryptjs, cookies, CSRF, Helmet y throttling | Validación de entradas, sesiones y controles básicos de seguridad |
| Pagos | Stripe Checkout y Redsys; modo simulado | Inicio y confirmación de pagos |
| Pruebas | Jest, Supertest y Playwright | Pruebas unitarias, API e interfaz en navegador |
| Entorno | pnpm, Docker Compose, configuración Render | Instalación, ejecución y opciones de despliegue |

Las versiones se toman de `package.json` y de los paquetes del workspace en el commit revisado; pueden variar en revisiones futuras.

## 5. Arquitectura y diseño

El proyecto es un monorepo pnpm con dos aplicaciones. `apps/web` contiene la interfaz Next.js. `apps/api` contiene la aplicación NestJS, organizada en módulos de autenticación, catálogo, contenido, pedidos, pagos, contacto y persistencia. Los controladores gestionan las solicitudes HTTP y los servicios concentran las reglas de negocio. Los DAO encapsulan las operaciones de persistencia con Prisma.

La copia local preparada aplica una arquitectura por capas con MVC adaptado a NestJS/Next.js y DAO explícitos. Las vistas están en Next.js; los controladores reciben las peticiones; los servicios aplican reglas; los DAO concentran consultas y escrituras por área; Prisma gestiona la conexión y el modelo relacional.

Ejemplo comprobado: `ProductsService` delega búsquedas y cambios de productos/categorías a `CatalogDao`, definido en `apps/api/src/prisma/dao/data-access.dao.ts`. Los flujos de pedido y estado de pago usan `OrderDao` y `CatalogDao` dentro de una transacción. También hay DAO para administración, contenido del sitio y mensajes de contacto. `PrismaService` queda en la infraestructura DAO y en la coordinación de transacciones; los servicios de negocio ya no consultan directamente los modelos de Prisma.

```mermaid
flowchart LR
  Navegador[Cliente web] --> Web[Next.js / React]
  Web --> API[API NestJS]
  API --> Modulos[Controladores y servicios]
  Modulos --> DAO[DAO de persistencia]
  DAO --> Prisma[PrismaService]
  Prisma --> DB[(SQLite o PostgreSQL)]
  API --> Pasarelas[Stripe / Redsys]
```

El diagrama resume las dependencias presentes en los manifiestos, módulos y servicios del repositorio.

Las clases principales del servidor siguen el reparto MVC adaptado a NestJS: el controlador recibe la petición, el servicio aplica la regla y el DAO habla con Prisma. El diagrama de clases recoge esa relación, no cada DTO ni cada página de Next.js. Para que cada clase, dependencia, método público y relación se lea con comodidad en el PDF, el diagrama se parte en cuatro láminas apaisadas: relaciones, controladores, servicios y DAO.

<!-- landscape-diagram -->
```mermaid
classDiagram
  direction TB
  class ProductsController
  class OrdersController
  class AuthController
  class PaymentsController
  class ContactController
  class ContentController
  class UsersController
  class CustomerController
  class HealthController
  class ProductsService
  class OrdersService
  class PaymentStateService
  class AuthService
  class UsersService
  class CustomerAuthService
  class RolesGuard
  class AdminGuard
  class CsrfGuard
  class CustomerGuard
  class PaymentsService
  class ContentService
  class CatalogDao
  class OrderDao
  class AdminDao
  class SiteContentDao
  class ContactMessageDao
  class CustomerDao
  class PrismaService

  ProductsController --> ProductsService : usa
  OrdersController --> OrdersService : usa
  OrdersController --> PaymentsService : inicia el pago
  OrdersController --> PaymentStateService : marca fallo de inicio
  AuthController --> AuthService : usa
  UsersController --> UsersService : solo ADMIN
  CustomerController --> CustomerAuthService : cuenta de cliente
  ContentController --> ContentService : usa
  RolesGuard --> AuthService : lee el rol
  AdminGuard --> AuthService : lee la sesión
  CustomerGuard --> CustomerAuthService : lee la sesión
  PaymentsController --> PaymentsService : usa
  ContactController --> ContactMessageDao : usa
  ProductsService --> CatalogDao : delega
  OrdersService --> CatalogDao : lee precio y stock
  OrdersService --> OrderDao : crea el pedido
  OrdersService --> SiteContentDao : lee el envío
  OrdersService --> PaymentStateService : cambia el estado
  PaymentStateService --> OrderDao : actualiza
  PaymentStateService --> CatalogDao : ajusta stock
  PaymentsService --> OrderDao : lee el pedido
  PaymentsService --> PaymentStateService : confirma
  PaymentsService --> ContentService : lee el cobro
  ContentService --> SiteContentDao : lee y guarda
  AuthService --> AdminDao : sesión
  UsersService --> AdminDao : cuentas del panel
  CustomerAuthService --> CustomerDao : cuenta de cliente
  CustomerAuthService --> AuthService : huella del token
  CatalogDao --> PrismaService
  OrderDao --> PrismaService
  AdminDao --> PrismaService
  SiteContentDao --> PrismaService
  ContactMessageDao --> PrismaService
  CustomerDao --> PrismaService
```

<!-- landscape-diagram -->
```mermaid
classDiagram
  direction LR
  class ProductsController {
    -products: ProductsService
    +categories(locale)
    +list(locale, category)
    +bySlug(slug, locale)
    +quote(body, locale)
    +adminCategories()
    +createCategory(body)
    +removeCategory(id)
    +adminList()
    +adminOne(id)
    +create(body)
    +update(id, body)
    +remove(id)
    +upload(id, file)
  }
  class OrdersController {
    -orders: OrdersService
    -payments: PaymentsService
    -state: PaymentStateService
    +create(body)
    +byToken(token)
    +mine(req)
    +adminList()
    +adminOne(id)
    +adminUpdate(id, body)
  }
  class AuthController {
    -auth: AuthService
    +login(body, req, res)
    +logout(req, res)
    +me(req)
  }
  class PaymentsController {
    -payments: PaymentsService
    +methods()
    +mock(body)
    +stripeWebhook(req, signature)
    +stripeConfirm(body)
    +redsys(body)
  }
  class ContactController {
    -contactDao: ContactMessageDao
    +create(body)
    +list()
    +mark(id, body)
  }
  class ContentController {
    -content: ContentService
    +publicMap(locale)
    +adminMap(locale)
    +update(body)
    +upload(key, file, locale)
  }
  class UsersController {
    -users: UsersService
    +list()
    +create(body)
    +update(req, id, body)
  }
  class CustomerController {
    -customers: CustomerAuthService
    +register(body, req, res)
    +login(body, req, res)
    +logout(req, res)
    +me(req)
  }
  class HealthController {
    +health()
  }
  class AdminGuard {
    -auth: AuthService
    +canActivate(context)
  }
  class CsrfGuard {
    +canActivate(context)
  }
  class RolesGuard {
    -reflector: Reflector
    +canActivate(context)
  }
  class CustomerGuard {
    -customers: CustomerAuthService
    +canActivate(context)
  }
  ProductsController --> ProductsService
  OrdersController --> OrdersService
  OrdersController --> PaymentsService
  OrdersController --> PaymentStateService
  AuthController --> AuthService
  PaymentsController --> PaymentsService
  ContactController --> ContactMessageDao
  ContentController --> ContentService
  UsersController --> UsersService
  CustomerController --> CustomerAuthService
  AdminGuard --> AuthService
  CustomerGuard --> CustomerAuthService
```

<!-- landscape-diagram -->
```mermaid
classDiagram
  direction LR
  class ProductsService {
    -catalogDao: CatalogDao
    +list(locale, categorySlug)
    +bySlug(slug, locale)
    +categories(locale)
    +quote(body, locale)
    +adminList()
    +adminOne(id)
    +create(dto)
    +update(id, dto)
    +remove(id)
    +setImage(id, filename)
    +createCategory(dto)
    +removeCategory(id)
  }
  class OrdersService {
    -prisma: PrismaService
    -catalogDao: CatalogDao
    -orderDao: OrderDao
    -contentDao: SiteContentDao
    -payments: PaymentStateService
    +create(dto, locale)
    +releaseExpiredReservations(now)
    +forCustomer(email)
    +byToken(token)
    +adminList()
    +adminOne(id)
    +adminUpdate(id, dto)
    +toPublic(order)
  }
  class PaymentStateService {
    -prisma: PrismaService
    -orderDao: OrderDao
    -catalogDao: CatalogDao
    +transition(orderId, to, source)
  }
  class PaymentsService {
    -orderDao: OrderDao
    -content: ContentService
    -state: PaymentStateService
    +methods()
    +begin(orderId)
    +completeMock(publicToken, outcome)
    +stripeWebhook(rawBody, signature)
    +confirmStripe(publicToken)
    +redsysNotification(body)
  }
  class AuthService {
    -adminDao: AdminDao
    -dummyHash
    +hashToken(token)
    +login(email, password, res, req)
    +userFromToken(token)
    +logout(sessionId, res)
    +assertCsrf(header, expected)
  }
  class UsersService {
    -adminDao: AdminDao
    +list()
    +create(input)
    +update(actorId, id, input)
  }
  class CustomerAuthService {
    -customers: CustomerDao
    -auth: AuthService
    -dummyHash
    +register(name, email, password, res, req)
    +login(email, password, res, req)
    +userFromToken(token)
    +logout(sessionId, res)
  }
  class ContentService {
    -contentDao: SiteContentDao
    +map(locale)
    +adminFields(locale)
    +update(locale, values)
    +setImage(locale, key, filename)
    +imageDestination()
    +storedName(filename)
  }
  ProductsService --> CatalogDao
  OrdersService --> CatalogDao
  OrdersService --> OrderDao
  OrdersService --> SiteContentDao
  OrdersService --> PaymentStateService
  PaymentStateService --> OrderDao
  PaymentStateService --> CatalogDao
  PaymentsService --> OrderDao
  PaymentsService --> ContentService
  PaymentsService --> PaymentStateService
  AuthService --> AdminDao
  UsersService --> AdminDao
  CustomerAuthService --> CustomerDao
  CustomerAuthService --> AuthService
  ContentService --> SiteContentDao
```

<!-- landscape-diagram -->
```mermaid
classDiagram
  direction LR
  class CatalogDao {
    -prisma: PrismaService
    +findProducts(args, tx)
    +findFirstProduct(args, tx)
    +findProduct(args, tx)
    +createProduct(args, tx)
    +reserveStock(id, quantity, tx)
    +updateProduct(args, tx)
    +deleteProduct(args, tx)
    +countProducts(args, tx)
    +findCategories(args, tx)
    +findCategory(args, tx)
    +createCategory(args, tx)
    +deleteCategory(args, tx)
    +countCategories(tx)
    +upsertProductTranslation(args, tx)
  }
  class OrderDao {
    -prisma: PrismaService
    +createOrder(args, tx)
    +findOrder(args, tx)
    +findFirstOrder(args, tx)
    +findOrders(args)
    +updateOrders(args, tx)
    +updateOrder(args, tx)
    +nextOrderCounter(tx)
    +findPaymentEvent(where, tx)
    +createPaymentEvent(args, tx)
  }
  class AdminDao {
    -prisma: PrismaService
    +findAdminByEmail(email)
    +createSession(data)
    +findSessionByToken(tokenHash)
    +deleteSession(id)
    +deleteOtherSessions(userId, keepId)
    +findAdminById(id)
    +listAdmins()
    +createAdmin(data)
    +updateAdmin(args)
    +countActiveAdmins()
  }
  class SiteContentDao {
    -prisma: PrismaService
    +findContents(args, tx)
    +findContent(args, tx)
    +upsertContent(args, tx)
    +upsertMany(entries, locale)
  }
  class ContactMessageDao {
    -prisma: PrismaService
    +create(data)
    +findMany(args)
    +update(args)
  }
  class CustomerDao {
    -prisma: PrismaService
    +findByEmail(email)
    +create(data)
    +createSession(data)
    +findSessionByToken(tokenHash)
    +deleteSession(id)
  }
  class PrismaService {
    +onModuleInit()
    +onModuleDestroy()
  }
  CatalogDao --> PrismaService
  OrderDao --> PrismaService
  AdminDao --> PrismaService
  SiteContentDao --> PrismaService
  ContactMessageDao --> PrismaService
  CustomerDao --> PrismaService
```

Ejemplo real de la separación. `ProductsService.quote` no acepta un precio del navegador: pide los productos activos a `CatalogDao` y calcula con `priceCents` guardado.

```typescript
const products = await this.catalogDao.findProducts({
  where: { slug: { in: [...merged.keys()] }, active: true },
  include: { translations: true },
});
```

`CatalogDao.findProducts` es quien ejecuta la consulta, sobre el cliente de Prisma o sobre la transacción que le pase el servicio (`apps/api/src/prisma/dao/data-access.dao.ts`):

```typescript
findProducts<T extends Prisma.ProductFindManyArgs>(args: T, tx?: Transaction) {
  return (tx?.product ?? this.prisma.product).findMany(args);
}
```

El mismo criterio se usa al crear un pedido: `OrdersService.create` abre `prisma.$transaction`, vuelve a leer el producto con `CatalogDao`, rechaza un precio ausente o un stock insuficiente y solo entonces llama a `OrderDao.createOrder` y descuenta existencias.

### Modelo de datos

El esquema Prisma define las entidades que siguen. Las relaciones del diagrama se derivan de las claves y relaciones declaradas en `apps/api/prisma/schema.prisma`.

```mermaid
erDiagram
  AdminUser ||--o{ AdminSession : tiene
  Customer ||--o{ CustomerSession : tiene
  Category ||--o{ CategoryTranslation : traduce
  Category ||--o{ Product : agrupa
  Product ||--o{ ProductTranslation : traduce
  Order ||--|{ OrderItem : contiene
  Product o|--o{ OrderItem : referencia
  Order ||--o{ PaymentEvent : registra
```

Además existen `SiteContent`, `Counter` y `ContactMessage`. Los importes se almacenan en céntimos (`priceCents`, `subtotalCents`, `shippingCents`, `totalCents`). Los estados de pago y algunos otros códigos son cadenas, no enums de Prisma.

### Ejemplo de flujo de negocio: creación de pedido

1. El navegador envía los identificadores de producto y las cantidades.
2. `OrdersService` vuelve a consultar los productos activos en la base de datos.
3. El servicio valida disponibilidad, precio y límites de cantidad, calcula los totales y crea el pedido dentro de una transacción.
4. Se reserva el stock y el servicio de pagos selecciona transferencia, pasarela o modo de demostración según la configuración.
5. Los webhooks o la confirmación correspondiente actualizan el estado del pago; los cambios de estado gestionan la devolución o reserva de stock.

```mermaid
sequenceDiagram
  participant Cliente
  participant Orders as OrdersService
  participant DAO as OrderDao y CatalogDao
  participant Pay as PaymentsService
  participant Pasarela as Stripe o Redsys
  Cliente->>Orders: POST /api/orders
  Orders->>DAO: lee precio y reserva stock si queda existencia
  Orders-->>Cliente: pedido pendiente
  Cliente->>Pay: inicio de pago
  Pay->>Pasarela: sesión o formulario
  Pasarela->>Pay: webhook firmado
  Pay->>Pay: comprueba importe, moneda y referencia
  Pay->>Orders: transición idempotente
  Orders->>DAO: libera o mantiene el stock
```

Este flujo se basa en `apps/api/src/orders/orders.service.ts`, `apps/api/src/orders/payment-state.service.ts` y `apps/api/src/payments/payments.service.ts`.

## 6. Seguridad y gestión de usuarios

El panel está restringido por `AdminGuard` y, en las zonas sensibles, por `RolesGuard`. La sesión usa una cookie `httpOnly`, un token aleatorio cuya huella SHA-256 se guarda en la base y caduca a las doce horas. Las operaciones que modifican datos exigen CSRF. Las contraseñas se guardan con bcrypt.

Hay dos roles de panel:

- **ADMIN** gestiona usuarios, textos, datos de cobro y el estado de los pedidos, además del catálogo.
- **STAFF** gestiona productos y categorías, consulta pedidos y lee mensajes. La API responde 403 si intenta cobrar un pedido, editar textos o listar usuarios.

La pantalla `/admin/usuarios` lista las cuentas, permite crearlas, cambiar el rol y desactivarlas. Nadie puede desactivarse a sí mismo ni dejar el panel sin un ADMIN activo. Una cuenta desactivada no abre sesión.

La clientela tiene otra tabla y otra cookie (`/cuenta`). Sirve para consultar los pedidos hechos con ese correo. Comprar no exige cuenta y esa sesión no entra en el panel.

La semilla, fuera de producción, carga varias cuentas `@example.com` con contraseñas públicas de demostración. Están documentadas en el README como datos ficticios. En producción no se crean salvo `SEED_DEMO_USERS=true`. La cuenta inicial sigue saliendo de `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Volver a sembrar no cambia precios, stock ni textos salvo `SEED_OVERWRITE=true`, y no cambia la contraseña de administración salvo `ADMIN_RESET_PASSWORD=true`.

### Modelo de amenazas y lo que queda limitado

Los activos son el dinero del pedido, el stock, los datos del cliente, la sesión de administración y los textos de cobro. Quien llama a la API sin sesión es un visitante no fiable. La pasarela solo se cree si la firma, el importe, la moneda y la referencia coinciden con el pedido guardado.

En esta entrega se cerró, con pruebas, lo siguiente: límite global de peticiones y uno más estricto en pedidos y pagos; caducidad de reservas impagadas; reserva de stock condicionada a que queden unidades; transición de pago que no se aplica dos veces; simulación solo con `PAYMENTS_MOCK=true` y nunca en producción; `trust proxy` apagado salvo `TRUST_PROXY`; bloqueo de acceso por correo e IP; CORS limitado a `WEB_ORIGIN`; y cabeceras que impiden encajar la tienda en otro sitio.

El servicio público `https://behonush.onrender.com` ejecuta la versión DAO actual de la aplicación. Sigue limitado: no hay copia de seguridad automatizada ni almacén de objetos para las fotos. No hay política de privacidad ni borrado de datos personales. Firefox y WebKit no se ejecutaron aquí. Algunas dependencias transitivas de Prisma siguen con avisos altos que no se han forzado para no romper el cliente.

## 6 bis. Limitaciones conocidas

- Un solo idioma de interfaz (`es`), aunque el modelo admite más.
- El personal no cobra pedidos ni edita textos. No hay más roles.
- La cuenta de cliente lista pedidos por correo. Comprar no exige cuenta.
- Los pagos reales necesitan claves de Stripe o Redsys y un IBAN verdadero. La demostración no cobra.
- `https://behonush.onrender.com` es la URL pública de la versión DAO actual.

El repositorio contiene credenciales de demostración en `.env.example` y valores de desarrollo en Docker Compose. No deben utilizarse en un despliegue público. El script de inicio para Render rechaza la contraseña de ejemplo y una clave de sesión con el marcador de ejemplo, pero esta comprobación específica no protege automáticamente cualquier otra plataforma. En la copia local preparada, el servicio ya devuelve los métodos Bizum/tarjeta como no disponibles en producción cuando faltan pasarelas, rechaza iniciar esos pagos y deniega la ruta de finalización simulada. La transferencia bancaria sigue disponible.

## 7. Interfaz y usabilidad

Las páginas implementadas cubren inicio, catálogo, detalle de producto, cesta, pago, consulta de pedido, contacto, acceso administrativo y pantallas de gestión. La hoja CSS define cuadrículas, tarjetas de producto, navegación desplegable y estilos para el panel. El componente de navegación expone etiquetas accesibles, `aria-expanded`, `aria-controls`, cierre con Escape y retorno del foco al botón.

Los tests de navegador incluyen comprobaciones de menú, cesta, pago y tamaños de pantalla de escritorio y móvil; uno de los escenarios contempla 320 píxeles. El 10 de diciembre de 2026, Playwright en Chromium ejecutó 16 casos de escritorio y móvil: 14 pasaron y 2 se omitieron porque el propio test los reserva al escritorio. El recorrido cubre portada, catálogo, bombones sin precio, contacto, administración, cesta, checkout y edición de producto. No se ha realizado una auditoría de contraste ni una evaluación con usuarios.

## 8. Persistencia y datos de demostración

`apps/api/prisma/schema.prisma` declara SQLite como proveedor inicial. El script `scripts/prepare-prisma.mjs` prepara el esquema activo para SQLite o PostgreSQL según `DB_PROVIDER`. El README documenta la alternativa PostgreSQL y el comando de sincronización.

La marca, el logotipo, las fotografías de producto y los datos de contacto se usan con permiso de la titular del negocio. El detalle está en `CREDITS.md`. El nombre del proyecto y de la tienda es Benush. El dominio de contacto, por ejemplo `benush.es`, se conserva. El repositorio de GitHub sigue llamándose `Behnoush`, la rama de entrega es `dao-version-behnoush` y la URL de despliegue `https://behonush.onrender.com` no se ha renombrado.

`apps/api/prisma/seed.ts` crea la cuenta administrativa inicial y carga categorías, productos, textos e imágenes de ejemplo. El catálogo de ejemplo aparece marcado en la interfaz para distinguirlo del contenido definitivo. La semilla no sustituye una política de copias ni un plan de migración.

La aplicación sincroniza el esquema con `prisma db push`. Además, `apps/api/prisma/sql/` guarda la DDL versionada generada desde el mismo esquema: `001_schema_sqlite.sql` y `001_schema_postgresql.sql`. Esos scripts no se ejecutan solos al arrancar; documentan la implantación y pueden aplicarse a un motor vacío. No hay carpeta `prisma/migrations` de migraciones incrementales.

## 9. Plan de pruebas y evidencia

El proyecto utiliza Jest y Supertest para la API y las reglas de dominio, y Playwright para flujos de navegador. Los comentarios de desarrollo están en TSDoc.

| Funcionalidad crítica | Evidencia automatizada del repositorio | Resultado de esta revisión |
|---|---|---|
| Totales, presupuesto, pedido, sesión, roles, transiciones de stock y pagos mock | Tests Jest en `apps/api/src/**` | 12 suites, 42 tests unitarios pasaron en esta entrega. |
| Precio autoritativo, reserva de stock, pago fallido y transferencia | `apps/api/test/shop.e2e-spec.ts` | Incluidos en los 20 tests de integración, que pasaron con SQLite. |
| DAO de administración, catálogo, pedidos, contenido y contacto | `apps/api/test/dao.e2e-spec.ts` | 4 tests de integración contra SQLite pasaron. |
| Roles: STAFF frente a ADMIN, alta y baja de cuentas, pedidos del cliente | `apps/api/test/roles.e2e-spec.ts` | 3 tests de integración pasaron. |
| Acceso administrativo, CSRF, contacto e imágenes | `apps/api/test/shop.e2e-spec.ts` | Cubiertos por la suite de integración; pasaron. |
| Navegación, catálogo, edición y cesta/pago | `e2e/tests/shop.spec.ts` | 14 tests Chromium pasaron entre escritorio y móvil; 2 se omitieron por definición del test. Firefox y WebKit no se ejecutaron. |

El [resultado de ejecución](resultado-de-ejecucion.md) registra el comando, versiones y conteo de los tests pasados. No se calculó cobertura.

## 10. Instalación e implantación

Repositorio: https://github.com/miknesneroes73-coder/Behnoush/tree/dao-version-behnoush

```bash
git clone https://github.com/miknesneroes73-coder/Behnoush.git
cd Behnoush
git checkout dao-version-behnoush
```

El README documenta Node.js 20 o superior, pnpm 9, arranque de desarrollo con `./start.sh`, modo de un solo puerto con `./start-prod.sh` y ejecución mediante Docker Compose. También describe un servicio Render en `render.yaml`, comprobación de salud en `/api/health`, variables de entorno y opciones para PostgreSQL y proveedores de pago.

La URL pública `https://behonush.onrender.com` ejecuta la versión DAO actual de la aplicación. Salud, catálogo y textos responden; el panel sin sesión responde 401. El README advierte que el disco gratuito de Render puede borrarse en cada despliegue; antes de una demostración que conserve pedidos deben elegirse PostgreSQL o almacenamiento persistente. Las imágenes cargadas también requieren un volumen o almacenamiento externo duradero. En local, con tienda y API en el mismo puerto, el arranque fija `API_INTERNAL_URL` a ese puerto para que las páginas no busquen la API de desarrollo.

## 11. Comparación con el enunciado de Grupo Atrium

| Requisito | Evaluación | Evidencia y límite |
|---|---|---|
| Sistema de persistencia SQL/Hibernate/MongoDB | **Cumple** | Prisma con SQLite inicial y PostgreSQL documentado; esquema relacional y semilla. |
| Frameworks con complejidad suficiente | **Cumple** | Next.js, React, NestJS y Prisma, con pagos e integración de API en el monorepo. |
| Programación orientada a objetos | **Cumple** | Clases de servicios, controladores, módulos e inyección de dependencias en NestJS. |
| Patrones MVC/DAO | **Cumple** | Vistas Next.js, controladores NestJS, servicios y DAO (`CatalogDao`, `OrderDao`, `AdminDao`, `SiteContentDao`, `ContactMessageDao`), con un ejemplo real en la memoria. |
| Vista | **Cumple** | Interfaz Next.js con catálogo, cesta, pago, contacto y administración. |
| Código comentado y ayuda para desarrolladores | **Cumple** | TSDoc en los DAO, servicios, guardas, controladores y funciones de dominio, más la referencia de API. |
| Zonas restringidas, permisos y usuarios | **Cumple** | Roles ADMIN y STAFF, guardas en la API, pantalla de usuarios y cuentas de cliente. Los tests de `roles.e2e-spec.ts` comprueban permitido y prohibido. |
| Plan de pruebas unitarias | **Cumple** | Jest y Supertest: 42 tests unitarios y 20 de integración pasaron en esta entrega, incluidos roles, importe de pago, caducidad de reserva y semilla. Playwright cubre la tienda en Chromium. Firefox y WebKit no se ejecutaron. |
| Control de versiones Git | **Cumple** | Repositorio GitHub público; revisión basada en la rama `dao-version-behnoush`, commit `a418d11`. |
| Programa funcional con simulación y carga de datos | **Cumple en entorno local de prueba** | Semilla y modo de pago simulado en entorno no productivo. Portada, catálogo, cesta/checkout y panel fueron verificados con Chromium. |
| Implantación con acceso externo (valor añadido) | **Cumple** | `https://behonush.onrender.com` ejecuta la versión DAO actual. Las imágenes siguen en disco local. |
| Usabilidad y estética | **Parcial / sin evaluación final** | 14 pruebas Chromium de escritorio y móvil pasaron, incluida una vista de 320 px; no se realizó auditoría de accesibilidad ni test con usuarios. |
| Guía de implementación | **Incluida en la versión DAO** | README y `docs/tfm/Guia_tecnica_implementacion_Behnoush.md` cubren instalación, configuración, DB y despliegue. |
| Vídeo de demostración | **Incluido** | `docs/tfm/demo-behnoush.mp4`: 2 minutos y 19 segundos, 1,6 MB. Recorre tienda, cesta, pedido por transferencia, contacto, acceso ADMIN, la zona prohibida al personal y la gestión de usuarios. Lleva rótulos en español. No hay voz ni cobro real. |

## 12. Conclusión

El repositorio satisface una parte importante del alcance técnico de un TFM Full Stack: persistencia relacional, frontend, API, reglas de negocio, autenticación administrativa, integración preparada con pagos, datos de ejemplo, control de versiones y pruebas automatizadas. La preparación local añade comentarios de desarrollo, pruebas de servicios y DAO, la DDL del esquema y el arreglo del origen interno de la API cuando tienda y servidor comparten puerto. La verificación de esta entrega pasó en las dos compilaciones y en 62 pruebas de API (42 unitarias y 20 de integración).

La entrega incluye esta memoria, el código con semilla y scripts SQL, y el vídeo `docs/tfm/demo-behnoush.mp4`. El servicio público `https://behonush.onrender.com` ejecuta la versión DAO actual. El uso comercial requiere credenciales reales de pasarela y un IBAN correcto. Esta memoria no afirma que haya cobro real.

## Referencias del repositorio

- Repositorio: https://github.com/miknesneroes73-coder/Behnoush/tree/dao-version-behnoush
- Revisión examinada: rama `dao-version-behnoush`, commit `a418d11b8556dfb0b69139fde3096d3659ae18bc`.
- Fuentes principales: `README.md`, `package.json`, `apps/api/package.json`, `apps/web/package.json`, `apps/api/prisma/schema.prisma`, `apps/api/prisma/sql/`, `apps/api/src/**`, `apps/api/test/**`, `apps/web/src/**`, `e2e/**`, `render.yaml`, `docker-compose.yml` y `.env.example`.
- Enfoque: compilación, `pnpm test`, Playwright Chromium y una pasada manual del arranque en un solo puerto. Firefox y WebKit no se ejecutaron. La URL pública `https://behonush.onrender.com` ejecuta la versión DAO actual.
