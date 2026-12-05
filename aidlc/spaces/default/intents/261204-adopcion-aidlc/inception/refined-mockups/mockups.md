# Mockups — Mejora de observabilidad del visor (Angular)

Diseño de la mejora de observabilidad como **frontend Angular con componentes** (Q1 = C, Q7 = 3), desktop-first (Q6 = A), con los cinco estados por vista (Q3 = A) y componentes nuevos cuando haga falta (Q4 = B).

Contexto de entrada: `stories.md` (US1.1–US5.1) y `requirements.md`. No existen `rough-mockups/wireframes.md` ni `user-flow.md` (la ideación se omitió), así que el diseño parte directamente de las historias y los requisitos; no se inventan esos artefactos. Prácticas del equipo: `team-practices.md` (la UI pasa de vanilla a Angular, decisión Q7 = 3).

## Shell de la aplicación

```text
+--------------------------------------------------------------+
| aidlc-viewer                          [Intents][Pipeline]... |
+--------------------------------------------------------------+
|  Contenido de la pestaña activa                              |
|                                                              |
|                                                              |
+--------------------------------------------------------------+
| (toasts)                                                     |
+--------------------------------------------------------------+
```

- Navegación por **pestañas** en el shell: Intents · Pipeline · Aprobaciones · Actividad (Q2 = A). Detalle en panel, sin modales para contenido grande.
- Componente raíz `AppShellComponent` con `<nav aria-label="Secciones">` y `router-outlet`.

## Vista: Intents (US1.1, US1.2)

```text
+-------------------+------------------------------------------+
| Intents           | Detalle del intent                       |
| [buscar.........] | # 261204-adopcion-aidlc                   |
| > adopcion-aidlc  | Estado: activo (en curso)                |
|   otro-intent     | Progreso por fase:                       |
|                   |   Initialization  [x]                    |
|                   |   Inception       [-]  reverse-eng...    |
|                   |   Construction    [ ]                    |
+-------------------+------------------------------------------+
```

- `IntentListComponent` (lista + búsqueda) y `IntentDetailComponent` (progreso por etapa).
- Estado real: `deriveLive` como regla de precedencia (el evento de audit de cierre gana sobre el estado declarado); insignia de estado y etapa actual reconciliadas.

## Vista: Pipeline (US2.1, US2.2)

```text
+--------------------------------------------------------------+
| Pipeline del intent                                          |
| [Initialization]--[Inception*]--[Construction]--[Operation]  |
|                                                              |
| Etapa activa: reverse-engineering                            |
| Artefactos: developer-scan.md, memory.md, ...                |
+--------------------------------------------------------------+
```

- `PipelineTimelineComponent` (fases/etapas + estado) y `StageArtifactsComponent` (artefactos de la etapa activa).

## Vista: Aprobaciones (US3.1, US3.2)

```text
+--------------------------------------------------------------+
| Aprobaciones pendientes                                      |
| > requirements-analysis · Requisitos  [Ver documento]        |
|                                                              |
| Historial                                                    |
| > user-stories · aprobada · 2026-12-05                       |
| > practices-discovery · aprobada · 2026-12-04                |
+--------------------------------------------------------------+
```

- `ApprovalsPanelComponent` (pendientes + documento) y `ApprovalHistoryComponent` (historial de decisiones).

## Vista: Actividad (US4.1)

```text
+--------------------------------------------------------------+
| Actividad (audit)                                            |
| 12:01  STAGE_COMPLETED  reverse-engineering  (developer)     |
| 12:03  QUESTION_ASKED   requirements-analysis                 |
+--------------------------------------------------------------+
```

- `ActivityFeedComponent` con actor y hora, actualizado por SSE.

## Toasts (US5.1)

```text
+-------------------------------+   niveles: info | success | warning | error
| (i) Aprobación pendiente      |
+-------------------------------+
```

- `ToastComponent` (Angular CDK overlay) para eventos notables, con límite para no saturar.

## Estados por vista (Q3 = A)

| Vista | Vacío | Carga | Éxito | Error | Parcial |
|---|---|---|---|---|---|
| Intents | "Sin intents" + acción | skeleton de lista | lista con estado real | intent ilegible marcado, resto visible | lista truncada/paginada |
| Pipeline | "Sin etapas" | skeleton del timeline | timeline real | estado desconocido etiquetado | algunas etapas sin datos |
| Aprobaciones | "Nada pendiente" | skeleton | pendientes + documento | documento no disponible | historial parcial |
| Actividad | "Sin actividad" | skeleton del feed | eventos con actor/hora | evento ilegible omitido | feed paginado |

## Responsive (Q6 = A)

- Desktop-first: layout de dos columnas usable desde 1024px; en pantallas menores se apilan las columnas. Móvil fuera de alcance. Breakpoints de Tailwind: `lg` (1024px).
