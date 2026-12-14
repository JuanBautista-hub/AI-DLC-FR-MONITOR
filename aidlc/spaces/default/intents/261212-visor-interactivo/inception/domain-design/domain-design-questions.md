# Domain Design — Preguntas de Descomposición

## Q1. [Arquitectura] ¿Cómo descomponemos la UI sobre la app Angular existente?

A. Nuevos componentes Angular dedicados (Outline, Content, Editor, Linkage) que envuelven los servicios existentes (`ViewerDataService`, `ViewerStateService`).
B. Extender el componente existente (`DocumentViewer`) sin nuevos componentes.
X. Other (please specify)

[Answer]:A

## Q2. [Arquitectura] ¿Dónde vive el estado del borrador y del diff?

A. Servicios dedicados con `signals` (`ArtifactDraftService`, `DiffEngine`), reutilizando `ViewerDataService` para IO.
B. Todo en `ViewerStateService`.
X. Other (please specify)

[Answer]:A

## Q3. [Arquitectura] ¿Cómo integramos versiones/diff con el endpoint nuevo del backend?

A. Un `VersionHistoryClient` dedicado que llama al endpoint nuevo (historial/metadatos) y alimenta a `DiffEngine`.
B. Reutilizar `ViewerDataService` para el endpoint nuevo.
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: nuevos componentes Angular dedicados (Outline, Content, Editor, Linkage) que envuelven los servicios existentes.
- Q2: servicios dedicados con signals (`ArtifactDraftService`, `DiffEngine`), reutilizando `ViewerDataService` para IO.
- Q3: `VersionHistoryClient` dedicado al endpoint nuevo que alimenta `DiffEngine`.

- Looks correct
- Request changes

[Answer]: Looks correct
