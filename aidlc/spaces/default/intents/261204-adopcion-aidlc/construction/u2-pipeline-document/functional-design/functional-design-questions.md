# Functional Design — U2 (u2-pipeline-document)

Diseño funcional de la unidad U2 (pipeline + vista de documento, US2.1/US2.2).

## Q1. [Product] Flujo principal de pipeline y documento

A. Seleccionar intent → timeline de etapas → seleccionar etapa → ver sus artefactos → abrir un documento en el visor (Markdown).
B. Otro flujo (describir).
X. Other (please specify)

[Answer]:A

## Q2. [Product] Estados y seguridad del documento

A. Los cinco estados (vacío, carga, éxito, error, parcial); Markdown escapado/sandbox; documento no disponible muestra aviso sin bloquear.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Product] Componentes frontend de la unidad

A. `PipelineTimelineComponent`, `StageArtifactsComponent` y `DocumentViewerComponent` (reutilizable por U3), con props/estado.
B. Otra composición (describir).
X. Other (please specify)

[Answer]:A
