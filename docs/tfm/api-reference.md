# Referencia del API

Prefijo común: `/api`. Los cuerpos se validan en los DTO que corresponden; los endpoints modificadores del área administrativa requieren cookie de sesión y cabecera `x-csrf-token`. La tabla describe rutas declaradas en los controladores NestJS del commit revisado y las salvaguardas añadidas durante esta preparación.

| Método | Ruta | Acceso | Función |
|---|---|---|---|
| GET | `/health` | Público | Comprobación de salud. |
| GET | `/categories` | Público | Categorías visibles. |
| GET | `/products` | Público | Catálogo, con filtros opcionales. |
| GET | `/products/:slug` | Público | Detalle de producto. |
| POST | `/cart/quote` | Público | Recalcula cesta con precios de la base de datos. |
| POST | `/orders` | Público | Crea pedido y comienza el método seleccionado; el precio se obtiene en el servidor. |
| GET | `/orders/token/:token` | Token de pedido | Consulta pública acotada al pedido asociado al token. |
| GET | `/content` | Público | Contenido del sitio por idioma. |
| POST | `/contact` | Público con límite de intentos | Registra un mensaje de contacto. |
| POST | `/admin/login` | Público con límite de intentos | Inicia sesión administrativa y crea cookie de sesión. |
| GET | `/admin/me` | Sesión administrativa | Devuelve la identidad y el token CSRF de la sesión. |
| POST | `/admin/logout` | Sesión + CSRF | Cierra sesión. |
| GET | `/admin/categories` | Sesión administrativa | Lista categorías de administración. |
| POST | `/admin/categories` | Sesión + CSRF | Crea una categoría. |
| DELETE | `/admin/categories/:id` | Sesión + CSRF | Elimina una categoría. |
| GET | `/admin/products` | Sesión administrativa | Lista productos de administración. |
| GET | `/admin/products/:id` | Sesión administrativa | Consulta un producto para edición. |
| POST | `/admin/products` | Sesión + CSRF | Crea un producto. |
| PATCH | `/admin/products/:id` | Sesión + CSRF | Actualiza un producto. |
| DELETE | `/admin/products/:id` | Sesión + CSRF | Elimina un producto. |
| POST | `/admin/products/:id/image` | Sesión + CSRF | Carga una imagen de producto. |
| GET | `/admin/content` | Sesión administrativa | Lee campos editables del sitio. |
| PUT | `/admin/content` | Sesión + CSRF | Actualiza campos editables. |
| POST | `/admin/content/:key/image` | Sesión + CSRF | Carga imagen de contenido. |
| GET | `/admin/orders` | Sesión administrativa | Lista pedidos. |
| GET | `/admin/orders/:id` | Sesión administrativa | Detalle de pedido. |
| PATCH | `/admin/orders/:id` | Sesión + CSRF | Actualiza estado permitido del pedido. |
| GET | `/admin/messages` | Sesión administrativa | Lista mensajes de contacto. |
| PATCH | `/admin/messages/:id` | Sesión + CSRF | Marca un mensaje como leído/no leído. |
| GET | `/payments/methods` | Público | Devuelve métodos y disponibilidad según entorno y credenciales. |
| POST | `/payments/mock/complete` | No disponible en producción | Solo completa pagos de demostración fuera de producción. |
| POST | `/payments/stripe/webhook` | Firma Stripe | Procesa eventos firmados de Stripe. |
| POST | `/payments/stripe/confirm` | Token de pedido; requiere Stripe configurado | Consulta el resultado de una sesión Checkout. |
| POST | `/payments/redsys/notify` | Firma Redsys | Procesa notificación de Redsys. |

## Notas de seguridad

- El guard administrativo valida cookie de sesión y vencimiento; las operaciones mutables validan CSRF.
- La ruta de simulación está denegada con `NODE_ENV=production`; el servicio no inicia pagos simulados en producción cuando faltan credenciales de Redsys/Stripe. Se añadieron tests unitarios para estas reglas.
- Los tokens de pedido autorizan la lectura de ese pedido. No incluirlos en registros públicos, capturas de memoria ni mensajes de soporte.
- La transferencia no es una pasarela automatizada: el pago queda pendiente hasta que administración lo confirme.

## Fuentes

`apps/api/src/{health,products,orders,content,contact,auth,payments}/*.controller.ts`, `apps/api/src/auth/guards.ts` y `apps/api/src/payments/payments.service.ts`.
