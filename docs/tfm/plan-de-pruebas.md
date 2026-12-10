# Plan de pruebas

## Objetivo

Comprobar las funciones críticas de Behnoush: cálculo monetario, integridad de pedidos e inventario, transiciones de pago, autenticación y CSRF administrativos, disponibilidad segura de pagos, formularios e interacción de tienda.

## Herramientas

- Jest para pruebas unitarias.
- Supertest para pruebas de API integradas con NestJS.
- Playwright para flujos de navegador en Chromium, Firefox y WebKit, escritorio y móvil.

Son herramientas equivalentes adecuadas para una aplicación TypeScript/Node.js; JUnit se utiliza en proyectos Java y no es una dependencia apropiada para este stack.

## Casos críticos y criterios de aceptación

| ID | Función | Comprobación | Criterio de aceptación | Evidencia actual |
|---|---|---|---|---|
| UT-01 | Totales de cesta | Multiplicar precios en céntimos por cantidades y sumar líneas. | Total exacto; se rechaza cesta vacía o cantidad inválida. | `src/domain/money.spec.ts` |
| UT-02 | Conversión de importes | Aceptar coma o punto con máximo dos decimales. | Conversión exacta a céntimos; entradas inválidas rechazadas. | `src/domain/money.spec.ts` |
| UT-03 | Estados de pago | Probar transiciones permitidas y reintentos. | Solo transiciones previstas actualizan el estado. | `src/domain/payment-status.spec.ts` |
| UT-04 | Inventario | Pagar, fallar o reintentar un pedido. | Stock se reserva/devuelve según la transición. | `payment-state.service.spec.ts`, `orders.service.spec.ts` y `test/shop.e2e-spec.ts` |
| UT-05 | Firma Redsys | Generar, comparar firma y procesar código de respuesta. | Firma válida coincide; respuesta determina el resultado esperado. | `src/payments/redsys.spec.ts` |
| UT-06 | Simulación en producción | Establecer `NODE_ENV=production` sin claves de Redsys/Stripe. | Métodos mock no se anuncian; inicio sin pasarela falla; finalización mock se deniega. | `src/payments/payments.service.spec.ts`; pasó. |
| API-01 | Precio confiable | Enviar precio manipulado desde el cliente. | Rechazo o cálculo a partir de la base de datos; nunca se usa el precio del navegador. | `products.service.spec.ts`, `orders.service.spec.ts` y `test/shop.e2e-spec.ts` |
| API-02 | Creación de pedido | Crear pedido de producto disponible. | Pedido usa precio vigente y reserva stock. | `test/shop.e2e-spec.ts` |
| API-03 | Pago fallido | Simular rechazo en entorno de prueba. | Pedido cambia de estado y el stock se devuelve. | `test/shop.e2e-spec.ts` |
| API-04 | Transferencia | Crear transferencia y tratar de cobrar sin administración. | Pedido permanece pendiente; solo una sesión autorizada puede confirmarlo, con CSRF. | `test/shop.e2e-spec.ts` |
| API-05 | Administración | Consultar rutas protegidas sin sesión y mutar sin CSRF. | Sin sesión: 401; sin CSRF: 403 para cambios. | `test/shop.e2e-spec.ts` |
| API-06 | Contacto y limitación | Enviar formulario válido e intentos repetidos. | Mensaje consultable por administración; límite aplicado. | `test/shop.e2e-spec.ts` |
| UI-01 | Rutas públicas | Inicio, catálogo, contacto e inicio admin. | Encabezados y controles principales visibles. | `e2e/tests/shop.spec.ts` |
| UI-02 | Menús responsive | Abrir/cerrar navegación y categorías con teclado y ratón. | Estado accesible y elementos visibles en escritorio/móvil. | `e2e/tests/shop.spec.ts` |
| UI-03 | Cesta y pago | Añadir producto y recorrer cesta a checkout. | Contador y métodos disponibles reflejan la respuesta del API. | `e2e/tests/shop.spec.ts`; comprobado en Chromium escritorio y móvil en entorno local de prueba. |

## Ejecución documentada

Desde la raíz del proyecto:

```bash
pnpm test
pnpm e2e
```

`pnpm test` ejecuta la suite unitaria y de integración del workspace API. `pnpm e2e` prepara el navegador y ejecuta Playwright; la primera ejecución puede descargar dependencias de navegador. El servidor E2E usa una base temporal aislada y la recrea antes de cada ejecución, con pagos simulados solo para poder demostrar el flujo local.

## Estado de esta preparación

El 9 de diciembre de 2026 quedó registrado un resultado anterior: 14 tests unitarios, 8 de integración y 10 de Chromium. Esa pasada no se repitió aquí.

El 10 de diciembre de 2026, en Linux con Node.js 22.23.5, `pnpm test` dejó 31 tests unitarios y 12 de integración en verde, incluidas las pruebas nuevas de servicios y DAO. La API y la web compilaron. Playwright en Chromium dejó 14 tests en verde y 2 omitidos por el propio archivo. No se ejecutaron Firefox ni WebKit ni se calculó cobertura. El detalle está en [resultado de ejecución](resultado-de-ejecucion.md).
