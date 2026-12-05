# Interaction Spec — Componentes Angular

Especificaciones a nivel de componente (formato de `component-spec-template.md`). Se introduce Angular con componentes standalone; se reutilizan tokens Tailwind y se añaden componentes nuevos (Q4 = B). Accesibilidad: lo esencial — teclado y contraste (Q5 = B). Patrón de interacción: pestañas/paneles con detalle en panel, sin modales para contenido grande (Q2 = A).

## IntentListComponent

| Field | Value |
|---|---|
| Component | IntentListComponent |
| Description | Lista buscable de intents con su estado real |
| Category | display + navigation |

### States
| State | Description | Trigger |
|---|---|---|
| default | Lista con estado real | page load |
| loading | Skeleton de lista | fetch inicial |
| empty | "Sin intents" + acción | sin datos |
| error | Mensaje + reintentar | fallo de lectura |
| partial | Intent ilegible marcado, resto visible | dato corrupto |

### Props / Inputs
| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| intents | Intent[] | yes | — | Intents con estado derivado |
| query | string | no | "" | Filtro de búsqueda |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Lista a la izquierda, detalle a la derecha |
| <1024px | Lista apilada encima del detalle |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"` + `role="listitem"` |
| Keyboard interaction | Flechas para moverse, Enter para abrir |
| Label / aria-label | `aria-label="Lista de intents"` |
| Contrast ratio | 3:1 en bordes, 4.5:1 texto |
| Screen reader | Anuncia intent y su estado |
| Focus management | Foco visible en el item activo |

## IntentDetailComponent

| Field | Value |
|---|---|
| Component | IntentDetailComponent |
| Description | Progreso por etapa de un intent |
| Category | display |

### States
| State | Description | Trigger |
|---|---|---|
| default | Fases y estado por etapa | selección |
| loading | Skeleton | carga |
| empty | "Sin etapas" | intent sin etapas |
| error | Mensaje | fallo |
| partial | Algunas etapas sin datos | datos incompletos |

### Props / Inputs
| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| intent | Intent | yes | — | Intent seleccionado |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Panel derecho |
| <1024px | Debajo de la lista |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `region` con `aria-labelledby` |
| Keyboard interaction | Solo lectura; Tab al siguiente control |
| Label / aria-label | Título "Detalle de <intent>" |
| Contrast ratio | 4.5:1 texto |
| Screen reader | Anuncia fase y estado por etapa |
| Focus management | Sin trampas de foco |

## PipelineTimelineComponent

| Field | Value |
|---|---|
| Component | PipelineTimelineComponent |
| Description | Timeline de fases/etapas con estado real |
| Category | display |

### States
| State | Description | Trigger |
|---|---|---|
| default | Timeline con estado | carga |
| loading | Skeleton | carga |
| empty | "Sin etapas" | intent sin etapas |
| error | Mensaje | fallo |
| partial | Estado desconocido etiquetado | dato no reconocido |

### Props / Inputs
| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| stages | Stage[] | yes | — | Etapas con estado derivado |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Horizontal completo |
| <1024px | Scroll horizontal o apilado |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"` |
| Keyboard interaction | Flechas entre etapas |
| Label / aria-label | `aria-label="Timeline de etapas"` |
| Contrast ratio | 3:1 para marcas de estado |
| Screen reader | Anuncia etapa y estado |
| Focus management | Foco visible |

## StageArtifactsComponent

| Field | Value |
|---|---|
| Component | StageArtifactsComponent |
| Description | Artefactos de la etapa activa |
| Category | display |

### States
| State | Description | Trigger |
|---|---|---|
| default | Lista de artefactos | selección de etapa |
| loading | Skeleton | carga |
| empty | "Sin artefactos" | etapa sin archivos |
| error | Mensaje | fallo de lectura |
| partial | Algunos artefactos no disponibles | lectura parcial |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Columna bajo el timeline |
| <1024px | Apilado |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"` |
| Keyboard interaction | Tab en cada enlace de artefacto |
| Label / aria-label | `aria-label="Artefactos de la etapa"` |
| Contrast ratio | 4.5:1 |
| Screen reader | Anuncia nombre de archivo |
| Focus management | Foco visible en enlaces |

## ApprovalsPanelComponent

| Field | Value |
|---|---|
| Component | ApprovalsPanelComponent |
| Description | Aprobaciones y preguntas pendientes con su documento |
| Category | display + feedback |

### States
| State | Description | Trigger |
|---|---|---|
| default | Pendientes con documento | carga |
| loading | Skeleton | carga |
| empty | "Nada pendiente" | sin pendientes |
| error | Mensaje | fallo |
| partial | Documento no disponible marcado | lectura fallida |

### Props / Inputs
| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| approvals | Approval[] | yes | — | Pendientes del motor |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Columna principal |
| <1024px | Apilado |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"` |
| Keyboard interaction | Tab a "Ver documento" |
| Label / aria-label | `aria-label="Aprobaciones pendientes"` |
| Contrast ratio | 4.5:1, icono + texto de estado |
| Screen reader | Anuncia etapa y documento |
| Focus management | Foco visible |

## ApprovalHistoryComponent

| Field | Value |
|---|---|
| Component | ApprovalHistoryComponent |
| Description | Historial de aprobaciones resueltas |
| Category | display |

### States
| State | Description | Trigger |
|---|---|---|
| default | Decisiones con fecha | carga |
| loading | Skeleton | carga |
| empty | "Sin historial" | sin decisiones |
| error | Mensaje | fallo |
| partial | Historial parcial | datos incompletos |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Debajo de pendientes |
| <1024px | Apilado |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"` |
| Keyboard interaction | Solo lectura |
| Label / aria-label | `aria-label="Historial de aprobaciones"` |
| Contrast ratio | 4.5:1 |
| Screen reader | Anuncia decisión y fecha |
| Focus management | Sin trampas |

## ActivityFeedComponent

| Field | Value |
|---|---|
| Component | ActivityFeedComponent |
| Description | Feed de actividad real del audit con actor y hora |
| Category | display |

### States
| State | Description | Trigger |
|---|---|---|
| default | Eventos con actor/hora | carga |
| loading | Skeleton | carga |
| empty | "Sin actividad" | audit vacío |
| error | Mensaje | fallo |
| partial | Evento ilegible omitido | dato corrupto |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Columna completa |
| <1024px | Apilado |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="list"`, `aria-live="polite"` en el contenedor |
| Keyboard interaction | Solo lectura |
| Label / aria-label | `aria-label="Actividad"` |
| Contrast ratio | 4.5:1 |
| Screen reader | Anuncia evento, actor y hora al actualizarse |
| Focus management | Sin trampas |

## ToastComponent

| Field | Value |
|---|---|
| Component | ToastComponent |
| Description | Aviso breve de eventos notables |
| Category | feedback |

### States
| State | Description | Trigger |
|---|---|---|
| default | Toast visible | evento notable |
| loading | — | n/a |
| empty | Sin toasts | sin eventos |
| error | Toast de nivel error | evento de error |
| partial | Toasts agrupados/limitados | ráfaga de eventos |

### Props / Inputs
| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| level | `info \| success \| warning \| error` | yes | info | Nivel del aviso |
| message | string | yes | — | Texto del aviso |

### Responsive Behaviour
| Breakpoint | Behaviour |
|---|---|
| desktop (>1024px) | Esquina inferior derecha |
| <1024px | Esquina inferior |

### Accessibility
| Requirement | Implementation |
|---|---|
| ARIA role | `role="status"` (info/success), `role="alert"` (warning/error) |
| Keyboard interaction | Dismiss con Escape |
| Label / aria-label | Icono + texto (no solo color) |
| Contrast ratio | 4.5:1 |
| Screen reader | `aria-live="polite"` |
| Focus management | No roba el foco |

## Flujo de interacción (resumen)

```text
Intents -> seleccionar -> Detalle
Pipeline -> seleccionar etapa -> Artefactos
Aprobaciones -> Ver documento -> vista del documento
Actividad -> lectura continua (SSE)
Evento notable -> Toast (nivel)
```

Texto de respaldo: la persona navega por pestañas; al elegir un intent ve su progreso real y, en Pipeline, la etapa activa con sus artefactos. En Aprobaciones revisa las pendientes y su documento, y consulta el historial. La actividad se actualiza por SSE y los eventos notables aparecen como toasts.
