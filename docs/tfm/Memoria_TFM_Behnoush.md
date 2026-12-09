# Trabajo Fin de Máster

## Behnoush Chocolatería

**Memoria técnica basada en la inspección del repositorio**  
Grupo Atrium - Máster Full Stack Developer  
Autor/a: [Nombre y apellidos]  
Tutor/a: [Nombre del tutor o tutora]  
Fecha de revisión técnica: 9 de diciembre de 2026  
Fecha de entrega: [Completar]

> **Estado del documento:** memoria basada en el commit indicado y en una copia local de preparación, aún sin publicar. Los campos personales quedan abiertos. Compilaciones de API/web, 14 tests unitarios, 8 tests de integración y 10 comprobaciones Playwright en Chromium pasaron. Dos casos Playwright se omitieron por estar reservados al escritorio. No se ejecutó Firefox/WebKit ni se verificó un despliegue en vivo.

## Resumen

Behnoush es una aplicación web de comercio electrónico para un obrador de chocolate. El repositorio describe una tienda de productos artesanales con catálogo, cesta, proceso de pedido, alternativas de pago y un área privada de administración. La interfaz pública se desarrolla con Next.js y React; la API se implementa con NestJS y TypeScript. Prisma proporciona el acceso a datos, con SQLite como configuración inicial y PostgreSQL como alternativa documentada.

La aplicación administra productos, categorías, contenido del sitio, pedidos, pagos y mensajes de contacto. Incluye una cuenta administrativa inicial, sesiones protegidas y protección CSRF. Para pagos contempla transferencia bancaria, Redsys y Stripe Checkout. En desarrollo/pruebas permite una simulación sin cobro real; en producción no presenta Bizum/tarjeta como disponibles si falta una pasarela y bloquea la finalización simulada.

El proyecto tiene base técnica suficiente para defender competencias full stack: separación entre aplicación web y API, persistencia relacional, operaciones de comercio, autenticación, integración de pagos y pruebas con Jest, Supertest y Playwright. En la copia local de preparación se añadió documentación de API y se bloqueó el modo de pagos simulados en producción. Las compilaciones, pruebas API/unitarias y recorridos de interfaz Chromium se verificaron; permanecen pendientes la revisión final de accesibilidad y la acreditación de un despliegue real.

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

El commit revisado no acredita que el comercio opere actualmente, que exista una pasarela de pago real configurada ni que haya un despliegue público activo. En esta preparación sí se ejecutaron y registraron las pruebas descritas en el apartado 9. Tampoco se encontró un vídeo de demostración en el repositorio.

## 3. Requisitos del sistema

### Requisitos funcionales derivados del código

1. El visitante debe poder explorar el catálogo y las categorías.
2. El cliente debe poder preparar una cesta y enviar un pedido con sus datos de contacto y entrega.
3. El servidor debe obtener precios y existencias desde la base de datos, no confiar en el precio aportado por el navegador.
4. El sistema debe registrar el método y estado de pago y actualizar el pedido a partir de la pasarela o de la administración.
5. El área administrativa debe permitir mantener catálogo, contenido, pedidos y mensajes.
6. El formulario público de contacto debe almacenar mensajes para consulta administrativa.

Estas necesidades se deducen de las rutas, servicios, modelos y pantallas presentes; no se ha localizado un documento formal de requisitos aprobado por un tutor o cliente.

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

El diagrama resume las dependencias presentes en los manifiestos, módulos y servicios del repositorio. No implica que se haya medido el comportamiento del sistema en ejecución.

### Modelo de datos

El esquema Prisma define las entidades que siguen. Las relaciones del diagrama se derivan de las claves y relaciones declaradas en `apps/api/prisma/schema.prisma`.

```mermaid
erDiagram
  AdminUser ||--o{ AdminSession : tiene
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

Este flujo se basa en `apps/api/src/orders/orders.service.ts`, `apps/api/src/orders/payment-state.service.ts` y `apps/api/src/payments/payments.service.ts`.

## 6. Seguridad y gestión de usuarios

El área administrativa está restringida por `AdminGuard`. La sesión utiliza una cookie `httpOnly`, token aleatorio cuya huella SHA-256 se guarda en la base de datos, expiración de doce horas y token CSRF para operaciones que modifican datos. La contraseña inicial se almacena con bcrypt. El inicio de sesión y el formulario de contacto tienen límites de peticiones configurables.

La documentación del repositorio define una única cuenta de administración inicial. Esto proporciona una zona restringida, pero no un sistema de roles diferenciados ni una gestión completa de múltiples usuarios. El requisito de permisos queda parcialmente cubierto: hay autorización de administración, aunque no hay evidencia de permisos por rol.

El repositorio contiene credenciales de demostración en `.env.example` y valores de desarrollo en Docker Compose. No deben utilizarse en un despliegue público. El script de inicio para Render rechaza la contraseña de ejemplo y una clave de sesión con el marcador de ejemplo, pero esta comprobación específica no protege automáticamente cualquier otra plataforma. En la copia local preparada, el servicio ya devuelve los métodos Bizum/tarjeta como no disponibles en producción cuando faltan pasarelas, rechaza iniciar esos pagos y deniega la ruta de finalización simulada. La transferencia bancaria sigue disponible.

## 7. Interfaz y usabilidad

Las páginas implementadas cubren inicio, catálogo, detalle de producto, cesta, pago, consulta de pedido, contacto, acceso administrativo y pantallas de gestión. La hoja CSS define cuadrículas, tarjetas de producto, navegación desplegable y estilos para el panel. El componente de navegación expone etiquetas accesibles, `aria-expanded`, `aria-controls`, cierre con Escape y retorno del foco al botón.

Los tests de navegador incluyen comprobaciones de menú, cesta, pago y tamaños de pantalla de escritorio y móvil; uno de los escenarios contempla 320 píxeles. En Chromium se verificaron 10 casos en ambos tamaños, incluidos portada, catálogo, contacto, administración, cesta, checkout y edición de producto. Se inspeccionó una captura de la portada en ejecución. No se ha realizado una auditoría de contraste/accesibilidad ni una evaluación con usuarios.

## 8. Persistencia y datos de demostración

`apps/api/prisma/schema.prisma` declara SQLite como proveedor inicial. El script `scripts/prepare-prisma.mjs` prepara el esquema activo para SQLite o PostgreSQL según `DB_PROVIDER`. El README documenta la alternativa PostgreSQL y el comando de sincronización.

`apps/api/prisma/seed.ts` crea la cuenta administrativa inicial y carga categorías, productos, textos e imágenes de ejemplo. El catálogo de ejemplo aparece marcado en la interfaz para distinguirlo del contenido definitivo. La semilla no sustituye una política de copias ni un plan de migración. No se ha localizado una carpeta de migraciones Prisma versionadas; el procedimiento documentado usa `prisma db push`.

## 9. Plan de pruebas y evidencia

El proyecto utiliza Jest y Supertest para la API y las reglas de dominio, y Playwright para flujos de navegador. Estos son equivalentes adecuados a JUnit para el stack TypeScript; el requisito no debe interpretarse como obligación de introducir Java o JUnit en una aplicación que no usa Java.

| Funcionalidad crítica | Evidencia automatizada del repositorio | Resultado de esta revisión |
|---|---|---|
| Totales, conversión monetaria, transiciones, firma y protección de pagos mock | Tests Jest en `apps/api/src/**` | 14 tests unitarios pasaron en esta preparación local. |
| Precio autoritativo, reserva de stock, pago fallido y transferencia | `apps/api/test/shop.e2e-spec.ts` | Los 8 tests de integración pasaron con SQLite y la semilla del catálogo actual. |
| Acceso administrativo, CSRF, contacto e imágenes | `apps/api/test/shop.e2e-spec.ts` | Cubiertos por la suite de integración; pasaron. |
| Navegación, catálogo, edición y cesta/pago | `e2e/tests/shop.spec.ts` | 10 tests Chromium pasaron entre escritorio y móvil; dos casos se omitieron por definición del test. |

El [resultado de ejecución](Resultado_pruebas_Behnoush.md) registra el comando, versiones y conteo de los tests pasados. No se calculó cobertura.

## 10. Instalación e implantación

El README documenta Node.js 20 o superior, pnpm 9, arranque de desarrollo con `./start.sh`, modo de un solo puerto con `./start-prod.sh` y ejecución mediante Docker Compose. También describe un servicio Render en `render.yaml`, comprobación de salud en `/api/health`, variables de entorno y opciones para PostgreSQL y proveedores de pago.

Esto acredita preparación de despliegue en el código, no una implantación real. No se ha verificado URL pública, estado de servicio, persistencia tras redeploy ni callback real de Redsys/Stripe. El README advierte que el disco gratuito de Render puede borrarse en cada despliegue; antes de una demostración que conserve pedidos deben elegirse PostgreSQL o almacenamiento persistente. Las imágenes cargadas también requieren un volumen o almacenamiento externo duradero.

## 11. Comparación con el enunciado de Grupo Atrium

| Requisito | Evaluación | Evidencia y límite |
|---|---|---|
| Sistema de persistencia SQL/Hibernate/MongoDB | **Cumple** | Prisma con SQLite inicial y PostgreSQL documentado; esquema relacional y semilla. |
| Frameworks con complejidad suficiente | **Cumple, sujeto a defensa** | Next.js, React, NestJS, Prisma, pagos e integración API en monorepo. La memoria debe explicar decisiones y aprendizaje. |
| Programación orientada a objetos | **Cumple** | Clases de servicios, controladores, módulos e inyección de dependencias en NestJS. |
| Patrones MVC/DAO | **Cumple con adaptación al stack** | Capas documentadas con ejemplo real; vistas Next.js, controladores NestJS, servicios y DAO (`CatalogDao`, `OrderDao`, `AdminDao`, `SiteContentDao`, `ContactMessageDao`). No es MVC Java clásico. |
| Vista | **Cumple** | Interfaz Next.js con catálogo, cesta, pago, contacto y administración. |
| Código comentado y ayuda para desarrolladores (JavaDoc) | **Parcial** | JavaDoc no aplica a TypeScript. Se incluyó referencia API y comentarios JSDoc en los DAO; falta ampliar comentarios a más módulos. |
| Zonas restringidas, permisos y usuarios | **Parcial** | Panel protegido y una cuenta administrativa; no hay roles diferenciados demostrados. |
| Plan de pruebas y JUnit | **Cumple en equivalente técnico; ejecución verificada** | Jest, Supertest y Playwright cubren funciones críticas; 14 tests unitarios, 8 API y 10 pruebas Chromium pasaron. |
| Control de versiones Git | **Cumple** | Repositorio GitHub público; revisión basada en commit `a590ebf`. |
| Programa funcional con simulación y carga de datos | **Cumple en entorno local de prueba** | Semilla y modo de pago simulado en entorno no productivo. Portada, catálogo, cesta/checkout y panel fueron verificados con Chromium. |
| Implantación con acceso externo (valor añadido) | **Pendiente de evidencia** | Hay configuración Render/Docker; no se verificó un despliegue público activo. |
| Usabilidad y estética | **Parcial / sin evaluación final** | Portada inspeccionada y pruebas responsive ejecutadas; no se realizó auditoría de accesibilidad ni test con usuarios. |
| Guía de implementación | **Incluida en la versión DAO** | README y `docs/tfm/Guia_tecnica_implementacion_Behnoush.md` cubren instalación, configuración, DB y despliegue. |
| Vídeo de demostración | **No localizado** | No se encontró un vídeo de demo en el repositorio inspeccionado. |

## 12. Conclusión

El repositorio satisface una parte importante del alcance técnico de un TFM Full Stack: persistencia relacional, frontend, API, reglas de negocio, autenticación administrativa, integración preparada con pagos, datos de ejemplo, control de versiones y pruebas automatizadas. La copia de preparación añade documentación, inicialización de SQLite reproducible, pruebas alineadas con el catálogo actual y salvaguardas para pagos demo en producción. La verificación local pasó en compilaciones, 22 pruebas API/unitarias y 10 recorridos Chromium.

Antes de entregar, deben completarse nombre del alumno y tutor, fecha formal, confirmar con Atrium el nivel de diagramas UML que exige y grabar el vídeo de demostración. El despliegue externo es un valor añadido pendiente de URL y comprobación con el titular de la infraestructura. El uso comercial requiere configurar credenciales reales de pasarela y datos bancarios correctos; esta preparación no afirma que exista pago real ni servicio público.

## Referencias del repositorio

- Repositorio: https://github.com/miknesneroes73-coder/Behnoush
- Revisión examinada: commit `a590ebfcd27cd358d60ba7cf7c5adc6ed4ea58ad` (`Merge dropdown navigation into main`).
- Fuentes principales: `README.md`, `package.json`, `apps/api/package.json`, `apps/web/package.json`, `apps/api/prisma/schema.prisma`, `apps/api/src/**`, `apps/api/test/**`, `apps/web/src/**`, `e2e/**`, `render.yaml`, `docker-compose.yml` y `.env.example`.
- Enfoque: inspección del commit base, cambios locales documentados, compilaciones, tests API/unitarios y navegador Chromium. La versión DAO se identifica en GitHub con la rama/etiqueta `dao-version-behnoush`. El despliegue externo se documenta tras verificarlo; Firefox y WebKit no se ejecutaron.
