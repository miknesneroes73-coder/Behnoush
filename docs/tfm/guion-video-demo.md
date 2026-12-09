# Guion para vídeo de demostración

Este guion prepara la grabación pedida en el enunciado. No es un vídeo ni afirma que se haya ejecutado la aplicación. Grabar solo después de iniciar el proyecto con datos autorizados y revisar que no se muestren secretos o datos personales reales.

## Preparación

- Usar una base de datos de demostración y credenciales propias de prueba.
- Confirmar que el catálogo aparece marcado como ejemplo mientras contenga datos ficticios.
- No mostrar contraseñas, claves de pasarela, tokens de pedido de otros clientes o un IBAN real.
- Si se enseña un pago simulado, decir que no hay cobro real y usar un entorno no productivo.
- Mantener visible la versión/commit que se está demostrando.

## Recorrido sugerido (5-7 minutos)

1. **Presentación (30 s):** propósito del proyecto y problema que resuelve.
2. **Catálogo (60 s):** inicio, categorías, ficha de producto, precio y stock.
3. **Cesta y pedido (90 s):** añadir producto, revisar total y completar datos ficticios.
4. **Pago (45 s):** demostrar transferencia pendiente o, solo en desarrollo, el flujo simulado; explicar que la aplicación no procesa tarjeta en el modo demo.
5. **Administración (90 s):** iniciar sesión de prueba, editar producto/contenido, revisar un pedido y un mensaje.
6. **Arquitectura (60 s):** mostrar frontend Next.js, API NestJS, Prisma y base relacional mediante los diagramas de la memoria.
7. **Calidad y cierre (45 s):** enseñar plan/test de funciones críticas, límites conocidos y próximos pasos.

## Lista antes de entregar

- El vídeo se reproduce completo y el texto/narración es entendible.
- La versión mostrada coincide con el código entregado.
- Se identifican claramente las funciones reales frente a las simuladas.
- No se exponen secretos ni información personal.
- El fichero final se añade al paquete de entrega y se enlaza desde la memoria.
