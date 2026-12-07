# Tech Stack Decisions — U3 (u3-approvals)

Tecnología de la vista de aprobaciones. Deriva de NFR5 (mantenibilidad), NFR1 (cobertura) y NFR3 (calidad de integración) de `requirements.md`.

Fuentes: `functional-spec.md`, `frontend-components.md`, `requirements.md`, `contract-summary.md` y `technology-stack.md`.

## NFR5.1 — Frontend

- **Angular standalone** con componentes (decisión del equipo: `## Corrections` de `team.md`; reforzada por Q7 = 3 de Refined Mockups).
- **Tailwind CSS** para estilos (tokens ya compilados en el backend).
- **Angular CDK** para accesibilidad y overlays.
- Reutiliza `ViewerDataService`/`ViewerStateService` de U1 (C3) y `DocumentViewerComponent` de U2 (C4): U3 no introduce un servicio de datos propio ni un cliente HTTP aparte.

## NFR5.2 — Pruebas

- **BDD**: Cucumber.js + Gherkin para los escenarios de US3.1 y US3.2, ejecutados vía scripts npm y en CI.
- **Unitarias**: TestBed (Karma/Jasmine) para `ApprovalsPanelComponent` y `ApprovalHistoryComponent`, escritas antes del código (TDD).

## NFR1.1 — Cobertura

- Piso de **80 % de líneas para el código nuevo** de la unidad, verificado en CI antes de integrar.

## NFR3.1 — Calidad de integración

- **ESLint + Prettier** y la suite verde antes de integrar; sin errores de tipos.

## Notas

- El backend se mantiene en Node.js/CommonJS y sirve el build Angular (deployable único). Esta unidad es solo frontend: no toca el backend ni el contrato de la API, salvo la extensión de paginación pendiente que anota `performance-requirements.md`.
