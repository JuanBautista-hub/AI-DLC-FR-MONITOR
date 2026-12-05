# Architecture Decisions — Domain Design

Registro de decisiones significativas tomadas en esta etapa.

## ADR-001: Adoptar Angular con componentes para el frontend del visor

- **Status**: Accepted
- **Date**: 2026-12-05
- **Context**: El visor actual es una SPA vanilla sobre `public/index.html`. La persona eligió (refined-mockups Q7 = 3) usar Angular con componentes para el frontend, lo que infiere un build de frontend y supersede la restricción "sin bundler" de los requisitos y la práctica de UI vanilla del equipo.
- **Decision**: El frontend del visor pasa a Angular con componentes standalone; el backend (Node.js/CommonJS, HTTP nativo) no cambia.
- **Consequences**:
  - Positive: estructura de componentes testeable, tipado, estado gestionado con signals, mejor mantenibilidad de la UI.
  - Negative: introduce build de frontend, curva de aprendizaje y una migración progresiva de las vistas existentes; convivencia temporal con la UI vanilla.
- **Alternatives Rejected**:
  - Mantener vanilla sin framework: menor coste inmediato, pero no satisface la decisión del usuario de usar componentes con un framework.
  - Otro framework (p. ej. React/Vue): viable, rechazado porque la persona eligió Angular.

## ADR-002: La UI consume la API existente; el backend conserva el dominio

- **Status**: Accepted
- **Date**: 2026-12-05
- **Context**: La observabilidad necesita el estado real (estado + audit). El backend ya expone `/api/*` y `/api/events` (SSE) y posee el lector del workspace y la reconciliación.
- **Decision**: La UI Angular consume la API HTTP/SSE existente; la reconciliación estado/audit sigue en el backend (`deriveLive`). El backend es dueño de las entidades (Intent, Stage, Approval, ActivityEvent, Document); el frontend usa view models y un servicio de datos que adapta la API (anti-corruption layer).
- **Consequences**:
  - Positive: no se duplica el modelo de dominio; la fuente de verdad del estado sigue en un solo lugar; la UI es reemplazable.
  - Negative: el frontend depende del contrato de la API; cambios de API afectan al ACL.
- **Alternatives Rejected**:
  - Añadir endpoints/servicios nuevos para estado reconciliado: se evaluará si el contrato actual no basta; por ahora el backend ya reconcilia.
  - Modelos de dominio duplicados en el frontend: duplica la lógica y crea dos fuentes de verdad.

## ADR-003: `DocumentViewerComponent` en Angular con render de Markdown

- **Status**: Accepted
- **Date**: 2026-12-05
- **Context**: R-01 señaló que faltaba la vista de documento (US2.2 AC2.2.3, US3.1). El visor actual tiene `public/viewer.html` con render propio.
- **Decision**: Se implementa `DocumentViewerComponent` en Angular con un renderizador Markdown, abierto desde artefactos de etapa y aprobaciones.
- **Consequences**:
  - Positive: cubre AC2.2.3 y la revisión de documentos de aprobación; una sola vista de documento en la nueva UI.
  - Negative: se debe portar/duplicar la lógica de render Markdown (deuda a unificar).
- **Alternatives Rejected**:
  - Reutilizar `public/viewer.html` embebido/abierto aparte: acopla la nueva UI a la página antigua y rompe la consistencia de componentes.

## ADR-004: Catálogo completo de componentes (frontend + backend)

- **Status**: Accepted
- **Date**: 2026-12-05
- **Context**: La persona eligió (Q1 = B) re-documentar todos los componentes del visor, no solo los del cambio.
- **Decision**: El catálogo incluye los componentes Angular de observabilidad y los componentes backend existentes, con ownership de entidades y dependencias explícitas. Cada entidad tiene un único dueño.
- **Consequences**:
  - Positive: un mapa completo y trazable del visor; base para Units Generation y Contract Design.
  - Negative: catálogo más grande que el mínimo del cambio; mayor mantenimiento documental.
- **Alternatives Rejected**:
  - Documentar solo los bloques del cambio: menor esfuerzo, pero no satisface la decisión del usuario de tener el catálogo completo.
