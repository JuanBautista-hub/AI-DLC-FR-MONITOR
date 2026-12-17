# Functional Specification — u1-pre-construction-skeleton

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md` y respuestas de `functional-design-questions.md`.
> Entidades: `entities.md` (fuente de verdad del modelo de datos). Reglas: `rules.md` (fuente de verdad de las reglas de negocio).

## Alcance del slice mínimo (walking skeleton)

U1 entrega el slice mínimo ejecutable de extremo a extremo: dominio, persistencia en disco, ruta HTTP mínima, stream SSE nuevo y servicio/banner Angular mínimo que lo consume. El banner mínimo incluye la etiqueta «Opcional / Sugerido» y las tres acciones operativas de extremo a extremo («Copiar prompt para la IA», «Continuar a Construction» y «No volver a recordar en este intent») persistiendo el resultado en disco (Q1 = A).

## Workflows

### W1 — Carga de configuración y evaluación inicial

- **Trigger:** el visor abre el intent seleccionado o recibe un cambio de estado por SSE.
- **Precondiciones:** existe un intent seleccionado.
- **Pasos:**
  1. El servicio Angular mínimo solicita `GET /api/pre-construction/reminders?intent=<slug>` (BR4.2).
  2. El backend lee la configuración de `preconstruction.reminders`; si no existe o tiene campos inválidos, fusiona con los defaults campo a campo (BR1.1, BR1.2, BR1.3, BR1.4).
  3. El backend lee `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` del intent seleccionado (BR4.3).
  4. El backend calcula aplicabilidad por intent (BR2.6) y genera los prompts (BR3.1).
  5. Devuelve `RemindersState` con `configuration`, `applicability`, `prompts` e `intent`.
  6. El servicio abre el stream SSE `GET /api/pre-construction/events?intent=<slug>` (BR4.1) y el banner evalúa BR2.7/BR3.5.
- **Postcondición:** la UI tiene el estado actual; el banner solo aparece si hay un recordatorio aplicable con `enabled: true` y `status: pending`.
- **Error:** si la API supera 5 s o falla, error no intrusivo con reintentar/recargar y se conserva el último estado válido (BR4.2).

### W2 — Transición del intent a Construction y aparición del banner

- **Trigger:** el estado del intent seleccionado cambia a Construction (anunciado por el estado/SSE existente del visor).
- **Pasos:**
  1. El servicio Angular mínimo detecta el cambio del intent seleccionado a Construction.
  2. Aplica BR2.7: si no hay recordatorio aplicable con `enabled: true` y `status: pending`, no muestra nada y la transición queda limpia.
  3. Si hay uno o ambos pendientes, renderiza un único banner ligero/popover no intrusivo con la etiqueta «Opcional / Sugerido» (BR3.5).
  4. Si ambos aplican, agrupa los dos recordatorios con sus acciones individuales de copiar prompt y la acción común «Continuar a Construction».
  5. El banner nunca bloquea la navegación ni el avance (BR3.3).
- **Postcondición:** el usuario puede copiar el prompt, continuar a Construction o no volver a recordar.

### W3 — Copiar prompt para la IA

- **Trigger:** clic en «Copiar prompt para la IA» de un recordatorio.
- **Pasos:**
  1. Toma el prompt generado para ese recordatorio (`prompts.database` o `prompts.uiMockups`) (BR3.1).
  2. Lo copia al portapapeles y muestra confirmación.
  3. Mantiene `status` en `pending` (BR3.2).
- **Error:** si el portapapeles falla, muestra error no intrusivo sin cambiar el estado.

### W4 — Continuar a Construction

- **Trigger:** clic en «Continuar a Construction» (individual o acción común del banner).
- **Pasos:**
  1. El servicio invoca `POST /api/pre-construction/reminders/continue` con `{ intent }` (BR2.3).
  2. El backend marca `status: skipped` en los recordatorios aplicables del intent seleccionado con `status` `pending` o `drafted` (BR2.3).
  3. Devuelve `RemindersState` actualizado; la UI refresca el estado y oculta el banner si ya no hay pendientes.
  4. La transición no se bloquea nunca (BR3.3).
- **Error:** si el intent no existe → 404; si la API falla o supera 5 s → error no intrusivo con reintentar/recargar y la transición sigue sin bloquearse (BR4.2).

### W5 — No volver a recordar en este intent

- **Trigger:** clic en «No volver a recordar en este intent».
- **Pasos:**
  1. El banner pide confirmación indicando que desactiva los recordatorios para todo el proyecto (BR3.4).
  2. Si el usuario confirma, invoca `POST /api/pre-construction/reminders/{reminder}/disable` (BR2.4).
  3. El backend pone `enabled: false` sin modificar `status` y devuelve el estado actualizado.
  4. Si el usuario cancela, no cambia nada.
- **Error:** si la API falla, error no intrusivo con reintentar/recargar y se conserva el último estado válido.

### W6 — Detección de artefactos y aprobación

- **Trigger:** cambio en disco de `database-schema.md` o `ui-mockups.md` del intent seleccionado (o acción de aprobar desde la vista de Diseño en U3).
- **Pasos:**
  1. Al detectar un artefacto para un recordatorio `enabled: true` y `status: pending`, el backend aplica `pending` → `drafted` (BR2.1) y emite evento `reminders`/`artifacts` por el SSE nuevo (BR4.1).
  2. Si el artefacto desaparece en el intent seleccionado y `status` es `drafted`, vuelve a `pending`; nunca modifica `approved`, `skipped` ni `enabled: false` (BR2.2).
  3. Aprobar solo es válido desde `drafted` → `approved`; si ya está `approved` es idempotente; si está `pending`/`skipped` devuelve 409 (BR2.5).
  4. Cambiar de intent seleccionado no modifica el estado persistido; solo recalcula la aplicabilidad mostrada (BR2.6).
- **Postcondición:** los estados persistidos y la aplicabilidad derivada quedan coherentes para el intent seleccionado.

### W7 — Errores, timeout y recuperación

- **Trigger:** cualquier llamada HTTP o conexión SSE del slice mínimo.
- **Pasos:**
  1. Las rutas HTTP aplican mismo origen y `x-viewer-token`; los errores se devuelven como RFC 9457 (`application/problem+json`) con 400/403/404/409/500 según contrato (BR4.2, BR4.3).
  2. El cliente usa timeout de 5 s; ante fallo muestra error no intrusivo con opción de reintentar/recargar y conserva el último estado válido (BR4.2).
  3. El SSE nuevo solo valida mismo origen; al conectar/reconectar recibe snapshot completo y reconecta con backoff (BR4.1).
  4. Ningún error de recordatorios bloquea la transición a Construction (BR3.3, BR4.2).

## State machine — ReminderStatus

| Estado actual | Evento | Condición | Siguiente estado | Acciones |
|---|---|---|---|---|
| pending | Artefacto detectado en el intent seleccionado | enabled true y existe el artefacto | drafted | Emitir evento `reminders` |
| drafted | Artefacto desaparece en el intent seleccionado | status drafted y deja de existir el artefacto | pending | Emitir evento `reminders` |
| drafted | Aprobar | intent y reminder válidos | approved | Devolver estado; emitir evento `reminders` |
| pending | Continuar a Construction | recordatorio aplicable al intent | skipped | Devolver estado; emitir evento `reminders` |
| drafted | Continuar a Construction | recordatorio aplicable al intent | skipped | Devolver estado; emitir evento `reminders` |
| pending, drafted, approved, skipped | No volver a recordar | recordatorio válido | mismo status | `enabled := false`; emitir evento `reminders` |
| approved | Aprobar (reintento) | ya approved | approved | 200 sin cambios; sin efecto duplicado |
| pending o skipped | Aprobar | estado no permite transición | sin cambio | 409 RFC 9457 |

Transiciones no permitidas: `approved` o `skipped` → `pending`/`drafted` por desaparición de artefacto; cualquier cambio de estado por cambio de intent seleccionado.

## Diagrama entidad-relación (derivado de `entities.md`)

```mermaid
erDiagram
    ReminderConfiguration ||--|| DatabaseReminder : contiene
    ReminderConfiguration ||--|| UiMockupsReminder : contiene
    DatabaseReminder ||--o| DesignArtifact : espera
    UiMockupsReminder ||--o| DesignArtifact : espera
```

<!-- Text fallback: ReminderConfiguration contiene un DatabaseReminder y un UiMockupsReminder (1 a 1 cada uno); cada recordatorio referencia como máximo un DesignArtifact del tipo correspondiente (database-schema o ui-mockups). -->

## Resumen de reglas (derivado de `rules.md`)

| ID | Regla (resumen) |
|---|---|
| BR1.1 | Defaults y fusión de configuración inválida al cargar |
| BR1.2 | Validación de `database` |
| BR1.3 | Validación de `uiMockups` y `externalUrl` |
| BR1.4 | Persistencia por proyecto en `preconstruction.reminders` |
| BR1.5 | Actualización parcial sin `status` |
| BR2.1 | `pending` → `drafted` al detectar artefacto |
| BR2.2 | `drafted` → `pending` al desaparecer el artefacto |
| BR2.3 | Continuar a Construction marca `skipped` |
| BR2.4 | No volver a recordar pone `enabled: false` |
| BR2.5 | Aprobar: `drafted` → `approved` idempotente |
| BR2.6 | Aplicabilidad por intent (incluye «No aplica») |
| BR2.7 | Visibilidad del banner solo con aplicable `enabled: true` y `pending` |
| BR3.1 | Prompts exactos por recordatorio y herramienta |
| BR3.2 | Copiar prompt mantiene `pending` |
| BR3.3 | Continuar a Construction nunca bloquea |
| BR3.4 | Confirmación de proyecto en «No volver a recordar» |
| BR3.5 | Banner en transición con etiqueta y agrupación |
| BR4.1 | SSE nuevo: snapshot inicial, eventos, mismo origen |
| BR4.2 | Errores RFC 9457, timeout 5 s, UI no bloqueante |
| BR4.3 | Confinamiento de lecturas y archivos de solo lectura |

## Notas de alcance

- La vista/pestaña de Diseño completa y el renderizado Mermaid SVG con zoom/pan pertenecen a U3; la experiencia completa del banner/prompts pertenece a U2.
- La integración del estado del intent para detectar la transición a Construction usa el estado/SSE existente del visor (`ViewerDataService` / `ViewerStateService`), fuera de los contratos nuevos de U1.
