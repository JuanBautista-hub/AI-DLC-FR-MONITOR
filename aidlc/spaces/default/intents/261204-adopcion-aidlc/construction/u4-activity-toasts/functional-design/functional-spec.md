# Functional Spec — U4 (u4-activity-toasts)

Comportamiento de actividad y toasts (US4.1, US5.1).

Fuentes: `unit-of-work.md` (U4 `u4-activity-toasts`), `unit-of-work-story-map.md`, `stories.md` (US4.1, US5.1), `requirements.md` (FR2.1, FR5.1), `components.md` (ActivityFeedComponent, ToastComponent) y `contract-summary.md` (C2/C3).

## Flujo

1. **Feed de actividad** → eventos del audit con actor y hora; se actualiza por SSE.
2. **Evento notable** → se muestra un toast con su nivel (info/success/warning/error), agrupado/limitado.
3. **Evento ilegible** → se omite sin romper el feed.

## Estados

### Actividad

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | sin eventos | mensaje |
| carga | carga | skeleton |
| éxito | eventos | feed con actor/hora |
| error | falla | mensaje + reintentar |
| parcial | evento ilegible | se omite y el resto continúa |

### Toasts

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | sin eventos | — |
| éxito | evento notable | toast con nivel |
| parcial | ráfaga | toasts agrupados/limitados |

## Criterios cubiertos

- US4.1: AC4.1.1–AC4.1.3 (feed con actor/hora, SSE, vacío).
- US5.1: AC5.1.1–AC5.1.2 (toast con nivel, agrupado/limitado).

## Integración

- `ViewerDataService` (C2 SSE) y `ViewerStateService` (C3).
