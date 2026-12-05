# Functional Spec — U3 (u3-approvals)

Comportamiento de la vista de aprobaciones (US3.1, US3.2).

Fuentes: `unit-of-work.md` (U3 `u3-approvals`), `unit-of-work-story-map.md`, `stories.md` (US3.1, US3.2), `requirements.md` (FR2.1, FR5.1), `components.md` (ApprovalsPanelComponent, ApprovalHistoryComponent) y `contract-summary.md` (C1/C3/C4).

## Flujo

1. **Pendientes** → lista de aprobaciones con etapa y documento.
2. **Ver documento** → abre `DocumentViewerComponent` (U2).
3. **Resolución** → en el harness (solo lectura aquí); al resolverse, pasa al historial.
4. **Historial** → decisiones (aprobada/rechazada) con fecha.

## Estados

### Aprobaciones pendientes

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | sin pendientes | mensaje |
| carga | carga | skeleton |
| éxito | pendientes | lista con etapa y documento |
| error | falla | mensaje + reintentar |
| parcial | documento no disponible | aviso sin bloquear el resto |

### Historial

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | sin decisiones | mensaje |
| carga | carga | skeleton |
| éxito | decisiones | decisión + fecha |
| error | falla | mensaje |

## Criterios cubiertos

- US3.1: AC3.1.1–AC3.1.4 (pendientes con documento, SSE, vacío, documento no disponible).
- US3.2: AC3.2.1–AC3.2.2 (historial con decisión/fecha, vacío).

## Integración

- `ViewerDataService`/`ViewerStateService` (C1/C3) y `DocumentViewerComponent` (C4, U2).
