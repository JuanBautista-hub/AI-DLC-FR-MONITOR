# Frontend Components — U2 (u2-pipeline-document)

Componentes, props/estado e integración de pipeline y documento (US2.1, US2.2).

## Jerarquía

```
PipelineView (ruta /pipeline)
├── PipelineTimelineComponent
└── StageArtifactsComponent
    └── DocumentViewerComponent
```

## PipelineTimelineComponent

- **Props**: `stages` (de `ViewerStateService`).
- **Estado**: ninguno propio.
- **Interacción**: seleccionar etapa; flechas + Enter (teclado).
- **Estados**: vacío, carga, éxito, error, parcial (estado desconocido etiquetado).

## StageArtifactsComponent

- **Props**: `artifacts` (de la etapa seleccionada).
- **Estado**: ninguno propio.
- **Interacción**: abrir un artefacto → `DocumentViewerComponent`.
- **Estados**: vacío, carga, éxito, error, parcial.

## DocumentViewerComponent

- **Props**: `path` (string, requerido), `kind` (`markdown|json|image|html|table`, opcional).
- **Salidas**: `closed`.
- **Interacción**: render de Markdown escapado; navegación por teclado; estados vacío/carga/éxito/error/parcial.
- **Seguridad**: escape/sandbox; documento no disponible muestra aviso sin bloquear.
- **Contrato**: C4 (reutilizable por U3).

## Integración

- `ViewerDataService`/`ViewerStateService` de U1 (reutilizados).
- Contratos C1 (REST), C2 (SSE) y C4 (DocumentViewer).
