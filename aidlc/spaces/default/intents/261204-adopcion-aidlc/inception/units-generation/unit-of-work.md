# Units of Work — Observabilidad del visor (Angular)

Descomposición vertical por vista (Q1 = A), granularidad gruesa de 4 unidades (Q2 = A), DAG topológico con paralelismo (Q3 = A), walking skeleton en la primera unidad (Q4 = A) y despliegue único (Q5 = A). Basado en `components.md` y `decisions.md` (Domain Design), `requirements.md` (FR/NFR), `stories.md` (US), `mockups.md` e `interaction-spec.md`.

| Unit ID | Directory | Kind | Complejidad |
|---|---|---|---|
| U1 | u1-skeleton-intents | ui | L |
| U2 | u2-pipeline-document | ui | M |
| U3 | u3-approvals | ui | M |
| U4 | u4-activity-toasts | ui | S |

## U1 — `u1-skeleton-intents` (walking skeleton)

- **Descripción**: slice mínimo de extremo a extremo. Scaffold Angular (standalone) + `AppShellComponent` con pestañas + `ViewerDataService` (ACL HTTP/SSE) + `ViewerStateService` (signals) + `IntentListComponent` + `IntentDetailComponent` leyendo el **estado real** desde la API existente.
- **Responsabilidades**: arranque de la app Angular, shell/navegación, acceso a datos, estado de UI, vistas de intents con sus cinco estados.
- **Cubre**: US1.1, US1.2.
- **Modelo de despliegue**: embebida en el deployable único (build Angular servido por el backend).
- **Notas**: es el walking skeleton; debe ejecutarse de verdad contra `/api/*` y `/api/events`. Aquí se establece el patrón de servicios y estados que reutilizan las demás unidades.

## U2 — `u2-pipeline-document`

- **Descripción**: vista de pipeline y de documento.
- **Responsabilidades**: `PipelineTimelineComponent` (timeline con estado real y estado desconocido etiquetado), `StageArtifactsComponent` (artefactos de la etapa activa) y `DocumentViewerComponent` (render de Markdown/JSON/imagen, cinco estados).
- **Cubre**: US2.1, US2.2.
- **Depende de**: U1 (shell, servicios de datos/estado).
- **Modelo de despliegue**: embebida en el deployable único.
- **Notas**: `DocumentViewerComponent` se reutiliza en U3.

## U3 — `u3-approvals`

- **Descripción**: vista de aprobaciones.
- **Responsabilidades**: `ApprovalsPanelComponent` (pendientes con documento) y `ApprovalHistoryComponent` (historial de decisiones), reutilizando `DocumentViewerComponent` de U2.
- **Cubre**: US3.1, US3.2.
- **Depende de**: U1, U2.
- **Modelo de despliegue**: embebida en el deployable único.

## U4 — `u4-activity-toasts`

- **Descripción**: feed de actividad y toasts.
- **Responsabilidades**: `ActivityFeedComponent` (eventos reales con actor/hora por SSE) y `ToastComponent` (eventos notables con nivel, agrupados).
- **Cubre**: US4.1, US5.1.
- **Depende de**: U1.
- **Modelo de despliegue**: embebida en el deployable único.

## Modelo de despliegue

Un único deployable: el backend Node (CommonJS, HTTP nativo) sirve el build Angular y mantiene la API/SSE. Las cuatro unidades son `ui` (superficies de frontend) que se integran en ese deployable.
