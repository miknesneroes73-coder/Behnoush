# Documentación TFM

Este directorio reúne la documentación técnica de entrega del proyecto **Benush Chocolatería**. Está basada en el repositorio y en la revisión de la rama `dao-version-behnoush`, commit `a418d11b8556dfb0b69139fde3096d3659ae18bc`.

## Documentos

- [Memoria del proyecto en PDF](Memoria_TFM_Behnoush.pdf): versión maquetada para revisar o imprimir. Los diagramas de clases van en páginas apaisadas.
- [Fuente editable de la memoria](Memoria_TFM_Behnoush.md): alcance, arquitectura y datos, seguridad, pruebas y comparación con el enunciado de Atrium.
- `generate-memoria-pdf.mjs`: regenera el PDF desde el Markdown. Necesita Chrome y, en `MEMORIA_PDF_TOOLS` (por defecto `/tmp/memoria-tools`), los paquetes `marked` y `mermaid`.
- [Guía técnica e implementación](Guia_tecnica_implementacion_Behnoush.md): instalación, configuración, persistencia, ejecución, pruebas, despliegue y pagos.
- [Referencia del API](api-reference.md): rutas HTTP, autenticación requerida y función principal.
- [Plan de pruebas](plan-de-pruebas.md): objetivos, casos críticos, comandos y estado de ejecución.
- [Resultado de ejecución](resultado-de-ejecucion.md): compilaciones, tests API/unitarios y navegador con versiones y límites.
- [Capturas verificadas](evidencia/): portada, catálogo y producto en escritorio/móvil.
- [Guion del vídeo de demo](guion-video-demo.md): recorrido propuesto y lista de comprobación para grabar la aplicación real.
- [Análisis de brechas](Analisis_brechas_y_cambios_TFM_Behnoush.md): elementos pendientes, recomendaciones y dependencias externas.

## Estado de preparación

- Los cambios de código y pruebas de esta entrega se publican en la versión DAO de Benush Chocolatería.
- La ejecución de esta entrega confirmó 42 pruebas unitarias, 20 de integración API y 14 comprobaciones Chromium en escritorio y móvil. Dos pruebas se omitieron porque están restringidas al escritorio. No se ejecutaron Firefox ni WebKit.
- `https://behonush.onrender.com` ejecuta la versión DAO actual. Las capturas locales de Chromium no son esa URL. Los documentos no afirman que el disco gratuito conserve pedidos entre despliegues.
- La memoria está a nombre de Kim Brian Sorensen, con fecha de entrega 11 de diciembre de 2026.
- El vídeo de demostración está en `demo-behnoush.mp4`.
- No se incluyen credenciales reales. Configurar secretos propios fuera del repositorio.

## Grafía del nombre

El nombre del proyecto es **Benush**. La grafía comercial de la tienda se conserva solo en los datos de contacto (por ejemplo `benush.es`). La URL `https://behonush.onrender.com` es el servicio de despliegue y no se renombra. La marca, el logotipo, las fotos de producto y esos datos de contacto se usan con permiso de la titular.
