# Análisis de brechas TFM y propuestas de cambio

## Alcance de la revisión

Repositorio base: [miknesneroes73-coder/Behnoush](https://github.com/miknesneroes73-coder/Behnoush), commit `a590ebfcd27cd358d60ba7cf7c5adc6ed4ea58ad`. La versión DAO incorpora los cambios de preparación y pruebas descritos aquí. El despliegue web debe comprobarse después de su publicación.

## Resultado por requisito

| Requisito Atrium | Estado | Motivo / evidencia que falta |
|---|---|---|
| Persistencia SQL/Hibernate/MongoDB | **Cumple** | Prisma con SQLite por defecto y PostgreSQL opcional, esquema relacional y semilla. |
| Complejidad de frameworks | **Cumple** | Next.js/React, NestJS, Prisma, dos aplicaciones, autenticación, pagos y flujos de comercio; explicar las decisiones en defensa. |
| Orientación a objetos | **Cumple** | Servicios y controladores como clases, módulos NestJS e inyección de dependencias. |
| MVC/DAO y patrones | **Cumple con adaptación al stack** | La copia preparada añade DAO de catálogo, pedidos, administración, contenido y contacto. La memoria describe las capas y un ejemplo real `ProductsService → CatalogDao → PrismaService`. |
| Vista | **Cumple** | Tienda, catálogo, cesta, pago, contacto y administración en Next.js. |
| Código comentado y JavaDoc | **Parcial** | JavaDoc no corresponde a TypeScript. Hay TSDoc en DAO, servicios, guardas, controladores y dominio crítico. La interfaz Next.js sigue sin comentarios equivalentes. |
| Permisos, zonas privadas y usuarios | **Parcial** | Una cuenta de administración y endpoints protegidos; no se observan roles diferenciados ni ciclo completo de usuarios. |
| Plan de pruebas / JUnit | **Cumple en equivalente técnico; verificado** | El 10 de diciembre de 2026 pasaron 31 tests unitarios, 12 de integración y 14 de Chromium. Dos escenarios se omitieron por regla del test. Firefox y WebKit no se ejecutaron. |
| Git | **Cumple** | Repositorio GitHub con commit identificable. |
| Simulación y carga de datos | **Cumple en entorno local de prueba** | Semilla y modo de pago demo probados mediante API y Chromium. El modo demo está bloqueado en producción. |
| Despliegue externo (valor añadido) | **Parcial** | `https://behonush.onrender.com` respondió el 10 de diciembre de 2026. Falta acreditar que pedidos e imágenes sobrevivan a un redespliegue. |
| Usabilidad y estética | **Parcial** | 14 comprobaciones Chromium en escritorio y móvil el 10 de diciembre de 2026. Siguen pendientes la auditoría de accesibilidad y una evaluación con usuarios. |
| Guía de implementación | **Incluida en la versión DAO** | El README y `docs/tfm/Guia_tecnica_implementacion_Behnoush.md` cubren instalación, variables, bases de datos y despliegue. |
| Vídeo de demo | **No localizado** | No se encontró vídeo en el repositorio revisado. |

## Cambios de código propuestos

Se distinguen los cambios locales ya hechos de lo que sigue pendiente. Los cambios se publican como versión DAO de Behnoush Chocolatería.

### Prioridad 0 - antes de aceptar pagos reales

1. **Pagos simulados - cambio local realizado.** La copia preparada rechaza el inicio y cierre de pagos mock en `NODE_ENV=production`, reporta Bizum/tarjeta como no disponibles cuando no hay pasarela y desactiva esas opciones en checkout. Se añadieron tests unitarios; pasaron en la ejecución disponible. El cambio debe revisarse con el proveedor de pagos antes de habilitar cobros reales.
2. **Revisar la configuración de credenciales para todos los destinos.** `.env.example` y `docker-compose.yml` contienen credenciales de demostración. `scripts/render-start.mjs` incluye comprobaciones específicas cuando detecta Render, pero no se encontró una protección equivalente general para cualquier hosting. Añadir validación explícita de configuración segura en cualquier modo de producción.
3. **Definir persistencia durable antes de desplegar.** El README advierte que el almacenamiento gratuito de Render puede borrarse al desplegar; SQLite y `UPLOAD_DIR` viven en disco local. Usar PostgreSQL gestionado o un volumen duradero y verificar copia/restauración de pedidos e imágenes.

### Prioridad 1 - calidad de entrega

4. **SQLite y suite - cambio local realizado y comprobado.** Se crea el archivo vacío antes de `prisma db push` en el helper de entorno, el arranque Docker y la preparación de pruebas. Se ajustaron los casos obsoletos al catálogo actual. La ejecución del 10 de diciembre de 2026 pasó 31 tests unitarios y 12 de integración.
5. **Añadir migraciones de base de datos versionadas.** El procedimiento observado usa `prisma db push`; introducir y documentar una estrategia de migraciones apta para despliegues repetibles, con un procedimiento de respaldo.
6. **Ampliar pruebas de pagos y seguridad.** Añadir casos de integración para webhook Stripe con firma válida/inválida, notificación Redsys alterada/repetida, idempotencia y rutas administrativas sin sesión/CSRF.
7. **API documentada en Markdown en la copia preparada.** `docs/tfm/api-reference.md` lista rutas y controles observados. Como mejora futura, derivar OpenAPI/Swagger de DTOs y documentar respuestas/códigos de error.
8. **Verificar despliegue real.** Publicar en un entorno de prueba, registrar URL y variables no sensibles, ejecutar health check, probar persistencia tras reinicio y adjuntar capturas. No incluir secretos en la memoria.

### Prioridad 2 - mejora de la defensa

9. **Decidir si una sola cuenta administrativa basta.** Es adecuada para una tienda pequeña en el alcance actual; si se necesita separar gestión de catálogo, pedidos y contenido, incorporar roles explícitos y pruebas de autorización por rol.
10. **Añadir auditoría de interfaz.** Revisar contraste, foco de teclado, etiquetas y estados de error con una lista de accesibilidad; adjuntar resultados verificables y capturas de escritorio/móvil.
11. **Preparar datos finales y vídeo.** Sustituir ejemplos por datos autorizados para la demo, mantener visible el aviso si quedan datos ficticios y grabar el recorrido funcional solicitado por Atrium.

## Entregables de documentación preparados

- **Memoria TFM**: descripción del problema y alcance, stack, arquitectura derivada del código, modelo de datos derivado del esquema, seguridad, pruebas existentes, comparación Atrium y limitaciones.
- **Guía técnica/de implementación**: dependencias, arranque, entorno, persistencia, tests disponibles, Docker, Render y pagos.
- **Plan de pruebas y resultado**: casos críticos y resultados completos para las suites ejecutadas.
- **Guion de vídeo**: recorrido de demostración y controles de privacidad.
- **Este análisis**: brechas, evidencia pendiente y cambios de código propuestos.

Las pruebas locales no demuestran aprobación del tutor, despliegue externo ni pagos reales. Firefox y WebKit no se ejecutaron. Los campos personales de portada deben completarse antes de entregar.

## Pendientes de evidencia para cerrar la entrega

- Completar nombre del estudiante, tutor/a y fecha formal.
- Revisar si Atrium solicita Firefox/WebKit además de Chromium y ejecutar esas variantes si forman parte del criterio de entrega.
- Obtener confirmación del tutor sobre UML de clases y equivalencia de Jest/Playwright para el requisito expresado como JUnit.
- Grabar el vídeo de demostración funcional.
- Si se quiere obtener el valor añadido de implantación externa, confirmar un despliegue estable y durable con URL verificable.
- Alinear la marca: el repositorio se llama `Behnoush`, el README y los paquetes usan `Behonush`, y algunos textos/atributos de marca usan `Benush`. Confirmar la grafía final y unificarla antes de la entrega.
