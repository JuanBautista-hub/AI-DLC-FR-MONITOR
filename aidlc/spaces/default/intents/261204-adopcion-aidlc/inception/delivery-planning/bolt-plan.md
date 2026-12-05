# Bolt Plan — Observabilidad del visor

Secuencia ordenada de **Bolts** (cada Bolt es una pasada de construcción sobre una o más unidades que termina en algo que funciona). Orden: walking skeleton primero, WSJF equilibrado, un Bolt por unidad, en serie (Q1–Q4 = A), sin bloqueos externos (Q5 = A). Mayor riesgo declarado: fiabilidad del estado real (Q6 = B).

Fuentes: `requirements.md`, `stories.md`, `mockups.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md` y `team-practices.md`.

## Bolt 1 — Walking skeleton (U1)

- **Unidades**: U1 → `u1-skeleton-intents`.
- **Walking skeleton**: sí. Prueba que el frontend Angular lee el estado reconciliado real de la API existente y lo muestra de punta a punta.
- **Definition of Done**: scaffold Angular + `AppShellComponent` + `ViewerDataService`/`ViewerStateService` + `IntentListComponent`/`IntentDetailComponent` (US1.1, US1.2); la app compila, se sirve desde el backend y muestra intents con su estado real; los cinco estados cubiertos.
- **Confidence hypothesis**: "El visor Angular puede leer el estado real (reconciliado estado/audit) desde la API y renderizarlo de extremo a extremo."
- **Demo**: abrir el visor, ver la lista de intents con estado real, seleccionar uno y ver el progreso por etapa.
- **Riesgo atacado**: fiabilidad del estado real (Q6 = B).

## Bolt 2 — Pipeline y documento (U2)

- **Unidades**: U2 → `u2-pipeline-document`.
- **Definition of Done**: `PipelineTimelineComponent`, `StageArtifactsComponent` y `DocumentViewerComponent` (US2.1, US2.2); estados vacío/carga/éxito/error/parcial; render de Markdown.
- **Confidence hypothesis**: "El estado por etapa y los documentos se renderizan correctamente y se pueden abrir desde artefactos."
- **Demo**: abrir Pipeline, ver el timeline con estado real y abrir un artefacto en el visor de documento.
- **Riesgo atacado**: la vista de documento (R-01 de Refined Mockups).

## Bolt 3 — Aprobaciones (U3)

- **Unidades**: U3 → `u3-approvals`.
- **Definition of Done**: `ApprovalsPanelComponent` y `ApprovalHistoryComponent` (US3.1, US3.2), reutilizando `DocumentViewerComponent` de U2; manejo de documento no disponible; historial con fecha.
- **Confidence hypothesis**: "Las aprobaciones pendientes se pueden revisar con su documento, y el historial refleja las decisiones."
- **Demo**: ver una aprobación pendiente, abrir su documento y consultar el historial.
- **Riesgo atacado**: cobertura de US3.1/US3.2.

## Bolt 4 — Actividad y toasts (U4)

- **Unidades**: U4 → `u4-activity-toasts`.
- **Definition of Done**: `ActivityFeedComponent` (SSE) y `ToastComponent` (niveles, agrupado) (US4.1, US5.1).
- **Confidence hypothesis**: "El feed se actualiza en vivo por SSE y los eventos notables aparecen como toasts sin saturar."
- **Demo**: la actividad se actualiza sola; un evento notable muestra un toast.
- **Riesgo atacado**: experiencia en vivo (Should/Could).

## Cumplimiento del DAG

B1→B2→B3→B4 respeta `u1 → u2 → u3` y `u1 → u4`. U4 depende solo de U1 y podría adelantarse; se coloca al final por valor (U3 Must por encima de U4 Should/Could), no por una restricción de dependencia.
