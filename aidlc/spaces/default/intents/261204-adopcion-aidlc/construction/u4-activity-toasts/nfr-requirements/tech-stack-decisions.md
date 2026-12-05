# Tech Stack Decisions — U4 (u4-activity-toasts)

Tecnología de actividad y toasts.

## NFR5.1 — Frontend

- Angular standalone + Angular CDK Overlay (toasts) + Tailwind.
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1.

## NFR5.2 — Pruebas

- Cucumber.js (BDD) + TestBed (Karma/Jasmine).

## NFR1.1 — Cobertura

- 80% de líneas para código nuevo (medido por Build and Test sobre la suite completa).

## NFR3.1 — Calidad de integración

- ESLint + Prettier y suite verde antes de integrar.
