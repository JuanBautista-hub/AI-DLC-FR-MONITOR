# Functional Spec — U2 (u2-pipeline-document)

Especificación de comportamiento de pipeline y vista de documento. Unidad `ui`; especifica flujos y transiciones de pantalla/estado. Implementa US2.1 y US2.2 (ver `stories.md`).

Fuentes: `unit-of-work.md` (U2 `u2-pipeline-document`), `unit-of-work-story-map.md`, `stories.md` (US2.1, US2.2), `requirements.md` (FR2.1, FR5.1), `components.md` (PipelineTimelineComponent, StageArtifactsComponent, DocumentViewerComponent) y `contract-summary.md` (C1/C2/C4).

## Flujo

1. **Selección de intent** → se carga el timeline de etapas.
2. **Timeline** → se muestran fases y estado por etapa; la etapa activa se resalta.
3. **Selección de etapa** → se listan sus artefactos.
4. **Abrir documento** → `DocumentViewerComponent` renderiza el Markdown/JSON.
5. **Refresco SSE** → el timeline y artefactos se actualizan sin recargar.

## Pantallas y estados

### Pipeline

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | intent sin etapas | mensaje explicativo |
| carga | carga en curso | skeleton |
| éxito | etapas disponibles | timeline con estado real |
| error | falla | mensaje + reintentar |
| parcial | estado desconocido | etiqueta "desconocido" sin romper |

### Etapa / artefactos

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | etapa sin archivos | mensaje |
| carga | carga | skeleton |
| éxito | artefactos listos | lista de artefactos |
| error | falla | mensaje + reintentar |
| parcial | artefacto no legible | lo disponible + marca |

### Documento

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | documento sin contenido | mensaje |
| carga | carga | skeleton |
| éxito | contenido | Markdown/JSON renderizado y escapado |
| error | no disponible | aviso sin bloquear |
| parcial | contenido incompleto | lo disponible + marca |

## Criterios cubiertos

- US2.1: AC2.1.1–AC2.1.3 (timeline con estado real, SSE, estado desconocido).
- US2.2: AC2.2.1–AC2.2.3 (etapa activa + artefactos, vacío, Markdown legible).

## Integración

- `ViewerDataService` (C1/C2) y reutilización del estado de U1.
- `DocumentViewerComponent` expone el contrato C4 para que U3 lo reutilice.
