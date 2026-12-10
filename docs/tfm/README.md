# Documentación TFM

Este directorio reúne la documentación técnica de entrega del proyecto **Behnoush Chocolatería**. Está basada en el repositorio y en la revisión del commit original `a590ebfcd27cd358d60ba7cf7c5adc6ed4ea58ad`, más las mejoras locales descritas en esta carpeta.

## Documentos

- [Memoria del proyecto en PDF](Memoria_TFM_Behnoush.pdf): versión maquetada para revisar o imprimir.
- [Fuente editable de la memoria](Memoria_TFM_Behnoush.md): alcance, arquitectura y datos, seguridad, pruebas y comparación con el enunciado de Atrium.
- [Guía técnica e implementación](Guia_tecnica_implementacion_Behnoush.md): instalación, configuración, persistencia, ejecución, pruebas, despliegue y pagos.
- [Referencia del API](api-reference.md): rutas HTTP, autenticación requerida y función principal.
- [Plan de pruebas](plan-de-pruebas.md): objetivos, casos críticos, comandos y estado de ejecución.
- [Resultado de ejecución](resultado-de-ejecucion.md): compilaciones, tests API/unitarios y navegador con versiones y límites.
- [Capturas verificadas](evidencia/): portada, catálogo y producto en escritorio/móvil.
- [Guion del vídeo de demo](guion-video-demo.md): recorrido propuesto y lista de comprobación para grabar la aplicación real.
- [Análisis de brechas](Analisis_brechas_y_cambios_TFM_Behnoush.md): elementos pendientes, recomendaciones y dependencias externas.

## Estado de preparación

- Los cambios de código y pruebas de esta entrega se publican en la versión DAO de Behnoush Chocolatería.
- La ejecución del 10 de diciembre de 2026 confirmó 37 pruebas unitarias, 15 de integración API y 14 comprobaciones Chromium en escritorio y móvil. Dos pruebas se omitieron porque están restringidas al escritorio. No se ejecutaron Firefox ni WebKit.
- `https://behonush.onrender.com` respondió ese día para el commit publicado `a83b270`. Las capturas locales de Chromium no son esa URL. Los documentos no afirman que el disco gratuito conserve pedidos entre despliegues.
- La memoria está a nombre de Kim Brian Sorensen, con fecha de entrega 11 de diciembre de 2026. No incluye tutor.
- El vídeo de demostración está en `demo-behnoush.mp4`.
- No se incluyen credenciales reales. Configurar secretos propios fuera del repositorio.

## Grafía del nombre

Se mantiene **Behnoush Chocolatería** en la memoria académica, conforme al nombre del repositorio indicado para la revisión. El código y los archivos originales contienen variantes de marca (`Behonush`, `Behnoush` y `Benush`). No se ha cambiado el texto de marca de la interfaz sin confirmación del titular.
