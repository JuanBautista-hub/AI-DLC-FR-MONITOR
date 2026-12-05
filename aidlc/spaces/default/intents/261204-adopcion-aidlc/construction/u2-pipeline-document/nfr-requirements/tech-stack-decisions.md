# Tech Stack Decisions — U2 (u2-pipeline-document)

Tecnología de pipeline y documento. Deriva de NFR5 (mantenibilidad), NFR1 (cobertura) y NFR3 (calidad).

## NFR5.1 — Frontend

- Angular standalone + Tailwind + Angular CDK.
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1.

## NFR5.2 — Pruebas

- Cucumber.js (BDD) + TestBed (Karma/Jasmine) para componentes/servicios.

## NFR1.1 — Cobertura

- 80% de líneas para código nuevo (medido por Build and Test sobre la suite completa).

## NFR3.1 — Calidad de integración

- ESLint + Prettier y suite verde antes de integrar.
