# Panorama de negocio

## Propósito
Visor local para explorar intents, etapas, artefactos y actividad AI-DLC, con una experiencia Angular para lectura interactiva de Markdown.

## Funcionalidades
- Seleccionar intents y revisar su progreso, historial, aprobaciones y artefactos.
- Consultar Markdown/JSON y otros documentos; el workspace ofrece índice, filtros, edición y herramientas de análisis.
- Servidor local Express proporciona datos del árbol AI-DLC y servicios del visor.

## Navegación observada
La entrada `/` lleva a `/intents`. El panel de artefactos del pipeline abre el lector `/document` integrado y rotulado «Volver a artefactos». `/workspace` existe como ruta separada; el shell no la enlaza. La URL directa `/workspace` abre el workspace pero el componente necesita `path` para cargar contenido. Para el análisis de evidencia de rutas, véase `architecture.md`.
