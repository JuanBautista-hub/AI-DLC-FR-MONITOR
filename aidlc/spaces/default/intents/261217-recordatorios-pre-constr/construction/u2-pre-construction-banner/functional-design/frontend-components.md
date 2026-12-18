# Componentes frontend — `u2-pre-construction-banner`

> Fuentes: `unit-of-work.md`, `requirements.md`, `components.md`, `contract-summary.md` y `functional-spec.md` (W1–W9).

## Jerarquía de componentes

```mermaid
graph TD
    AppShellComponent --> PreConstructionBannerComponent
    PreConstructionBannerComponent --> PreConstructionRemindersService
    DesignViewU3[DesignView · U3] --> PreConstructionRemindersService
    PreConstructionRemindersService --> ViewerState[ViewerStateService / ViewerDataService existentes]
    PreConstructionRemindersService --> C1[HTTP C1 · U1]
    PreConstructionRemindersService --> C2[fetch stream C2 · U1]
```

<!-- Text fallback: AppShellComponent muestra el banner global; banner y DesignView (U3) comparten PreConstructionRemindersService. El servicio usa el estado/SSE existente del visor y C1/C2 de U1; C2 se consume con fetch streaming para incluir el token. -->

| Pieza | Tipo | Responsabilidad |
|---|---|---|
| `PreConstructionRemindersService` | Servicio Angular raíz (`providedIn: 'root'`) | Signals, ACL HTTP, fetch-stream SSE autenticado, estado de conexión, transiciones de vista y métodos C3 compartidos. |
| `PreConstructionBannerComponent` | Componente standalone | Banner no intrusivo, recordatorios agrupados, acciones y confirmación de desactivación de proyecto. |
| `AppShellComponent` | Componente existente | Colocar el banner global fuera del `router-outlet` y cargarlo con el intent seleccionado. |

## Servicio y contrato C3

El servicio es la frontera única de U2 con C1/C2 y la API interna que consume U3.

### Signals compartidas

| Signal | Tipo | Uso |
|---|---|---|
| `configuration` | `ReminderConfiguration` | Valores de proyecto y estado de ambos recordatorios. |
| `applicability` | `Applicability` | `applies` / `not-applicable` calculado por intent. |
| `prompts` | `Prompts` | Texto exacto producido por U1 por herramienta. |
| `databaseArtifact` | `DesignArtifact` | Ruta, tipo, existencia y contenido opcional. |
| `uiMockupsArtifact` | `DesignArtifact` | Ruta, tipo, existencia y contenido opcional. |
| `bannerVisible` | `boolean` | Visible solo en Construction si hay algún `enabled=true`, `pending`, aplicable. |
| `loading` | `boolean` | Carga inicial o reintento HTTP. |
| `connectionState` | `connecting \| connected \| reconnecting \| disconnected` | Estado accesible de C2. |
| `error` | `Problem \| null` | Error HTTP RFC 9457 normalizado. |

### Métodos C3

| Método | Firma | Comportamiento |
|---|---|---|
| `load` | `(intentSlug: string) => Promise<void>` | Obtiene token de `/api/overview`, carga reminders/artifacts con HTTP y abre C2 para el intent seleccionado. |
| `copyPrompt` | `(reminder: ReminderKey) => Promise<void>` | Copia prompt exacto, conserva `status`. |
| `continueToConstruction` | `() => Promise<void>` | Envía `{ intent }`; no bloquea la navegación. |
| `disableReminder` | `(reminder: ReminderKey) => Promise<void>` | Se invoca solo tras confirmación de proyecto; envía intent/token. |
| `approveReminder` | `(reminder: ReminderKey) => Promise<void>` | Acción usada por U3; envía intent/token y actualiza estado compartido. |

### Integración SSE C2 con `fetch`

- Token: se obtiene una vez desde `/api/overview` y se envía en `x-viewer-token`; no se incluye en la URL.
- Petición: `GET /api/pre-construction/events?intent=<slug>`, `Accept: text/event-stream`, mismo origen.
- Lectura: procesar chunks, campos `id`/`event`/`data` y comentarios heartbeat; acumular eventos divididos entre chunks y validar JSON antes de adaptar.
- Reconexión: al corte, error o fin inesperado abortar el reader previo, pasar a `reconnecting`, esperar con backoff 1–30 s y reconectar. Reenviar el último id como `Last-Event-ID`; al reconectar aplicar el snapshot actual de C2.
- Ciclo de vida: cambio de intent y `ngOnDestroy` abortan reader y temporizador; eventos tardíos de generaciones previas se ignoran.
- No usar `EventSource` nativo para C2 porque no admite cabeceras personalizadas. El SSE existente del visor no cambia.

## `PreConstructionBannerComponent`

### Presentación y estado local

- Un `aside` no modal con `aria-label="Recordatorios de Pre-Construction"` y `aria-live="polite"` para confirmaciones/errores.
- Muestra «Opcional / Sugerido» y un bloque por recordatorio aplicable `pending` y `enabled`.
- Cada botón interactivo tiene un `data-testid` estable: copiar, continuar, desactivar, confirmar, cancelar y reintentar.
- Estado local mínimo: recordatorio pendiente de confirmar para desactivar y último aviso de copia; el resto procede de las signals del servicio.

### Interacciones

| Acción | Resultado |
|---|---|
| «Copiar prompt para la IA» | Invoca `copyPrompt`; muestra confirmación; no altera estado. |
| «Continuar a Construction» | Invoca `continueToConstruction`; el avance no espera al backend. |
| «No volver a recordar en este intent» | Abre confirmación que aclara el efecto de proyecto; cancelar no llama API; confirmar invoca `disableReminder`. |
| «Reintentar» | Invoca `load(intent)` y conserva el último estado válido durante la carga. |

### Accesibilidad y compatibilidad

- Orden de tabulación natural, activación Enter/Espacio, foco visible; Escape cancela la confirmación.
- El estado se expresa con texto, no solo color. Sin foco atrapado, modal bloqueante ni interceptación de navegación.
- No se añade funcionalidad a la UI vanilla heredada de `public/`.
- La ruta Diseño y Mermaid son responsabilidad de U3; U3 accede a los datos solamente por C3.
