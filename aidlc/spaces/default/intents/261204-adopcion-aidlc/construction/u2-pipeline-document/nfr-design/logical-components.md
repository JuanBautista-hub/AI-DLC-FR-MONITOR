# Logical Components — U2 (u2-pipeline-document)

Componentes lógicos, dominios de fallo y blast radius.

## Componentes

- **PipelineView** (UI) — timeline + artefactos.
- **PipelineTimelineComponent**, **StageArtifactsComponent**, **DocumentViewerComponent**.
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1.

## Dominios de fallo y blast radius

| Fallo | Afecta | No afecta | Mitigación |
|---|---|---|---|
| Documento no disponible | panel de documento | timeline/artefactos/shell | aviso sin bloquear |
| API de etapas cae | vista de pipeline | shell/otras pestañas | error + reintento |
| Estado de etapa desconocido | etiqueta | resto del timeline | etiqueta "desconocido" |

## Aislamiento

- `DocumentViewerComponent` aislado (contrato C4), reutilizable por U3.
