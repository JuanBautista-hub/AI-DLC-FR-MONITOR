# Componentes frontend — U6

## Jerarquía e interfaces

- El anfitrión de `WorkspaceViewComponent` recibe las intenciones de `BlockActionsComponent` U5 y las entrega a `AiActionsService`; no inyecta el texto completo del documento.
- `AiActionsService` conserva para cada acción `id`, `kind`, `blockText` y `status` (`idle`, `streaming`, `done`, `error`) conforme a C5. La ruta de origen es metadato local; nunca se manda como `paths` en acciones de bloque.
- `AiViewComponent` es la interfaz Angular existente que contiene el asistente; reutilizar su configuración, diálogo y canal C4 en vez de crear un segundo cliente incompatible. La acción `ask` abre el asistente con campo de pregunta; `summarize` inicia el resumen explícitamente solicitado por U5.
- U7 invoca el mismo punto de apertura con una consulta rápida. Esta entrada no requiere selección ni cambia el contrato C4.

El shell es el dueño del flotante y del punto de entrega de intenciones: escucha `AiActionsService`, abre `app-ai-view` y conserva la intención pendiente hasta que la instancia diferida esté lista. La vista reconoce `id` para consumirla una vez y utiliza su único cliente de streaming. Las selecciones generales `paths` y `history` se preservan por separado y no viajan en peticiones de bloque.

## Estados y accesibilidad

La apertura lleva el foco al encabezado o campo apropiado; al cerrar, restaurar el foco al activador disponible. Mostrar carga/streaming, respuesta parcial, finalización, cancelación, fallo y proveedor no configurado mediante texto y regiones de estado accesibles. Las respuestas se renderizan de forma segura. Cubrir fragmentación de eventos SSE, error antes y durante el stream, cierre prematuro, cancelación y doble activación.
