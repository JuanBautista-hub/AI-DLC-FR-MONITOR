# Code Generation Plan — U2 (u2-pipeline-document)

> **Reparación (Loop-back 5, Build and Test, 2026-12-10).** Este plan se revisa en un nuevo intento tras el loop-back autorizado por la persona («Retry with fix»). Motivo: los cuatro presupuestos de latencia en el navegador (render inicial, reflejo de un evento SSE, apertura de documento y toast visible) quedaban `Unverified` porque ninguna suite mide tiempos. A U2 le tocan tres: **render inicial del timeline < 1 s**, **reflejo de un evento SSE < 1 s** y **apertura de documento < 1 s**. Se **conservan** los pasos 1–7 ya construidos y se añaden los pasos 8–11 de la reparación.

## Summary

- Builds: vistas Angular de pipeline y de documento (US2.1, US2.2) **+ las aserciones de reloj de los presupuestos de latencia que declara U2**
- Touches: `src/app/pipeline/**`, `src/app/document/**`, `src/app/app.routes.ts`, `features/**`
- Tests: escenarios BDD (US2.1/US2.2) + pruebas unitarias por servicio/componente (TDD) **+ 3 aserciones de presupuesto de latencia (render inicial del timeline, reflejo SSE y apertura de documento), en Chrome Headless**

Metodología `custom`: escenarios BDD primero; luego prueba unitaria antes de cada componente.

## Steps

- [x] Step 1 — BDD scenarios first (US2.1, US2.2): ampliar `features/intents.feature` (o nuevo `features/pipeline.feature`) con Given/When/Then para timeline real, estado desconocido, artefactos de etapa, apertura y render de documento y documento no disponible.
- [x] Step 2 — PipelineTimelineComponent: TDD — prueba de estados (vacío/carga/éxito/error/parcial/desconocido), luego componente.
- [x] Step 3 — StageArtifactsComponent: TDD — prueba de lista de artefactos y apertura, luego componente.
- [x] Step 4 — DocumentViewerComponent (contrato C4): TDD — prueba de render Markdown escapado/carga/error/vacío, props `path`/`kind`, luego componente.
- [x] Step 5 — Routing `/pipeline` y `/document` + integración con `ViewerStateService`/`ViewerDataService` de U1.
- [x] Step 6 — BDD green + refactor: ejecutar escenarios y pruebas; ajustar sin cambiar comportamiento.
- [x] Step 7 — Build/test config y documentación: scripts, `code-summary` y trazabilidad.

## Pasos de la reparación (Loop-back 5, 2026-12-10)

- [x] Step 8 — **Red**: aserción de reloj del presupuesto de **render inicial del timeline < 1 s** (NFR4.2, T-RENDER) en `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts`: se mide con `performance.now()` el tiempo entre el arranque del componente y el primer render con datos (timeline y artefactos de la etapa activa), y se afirma que queda por debajo de 1000 ms. La medición se hace en el runner real (Chrome Headless), que es el motor de navegador del proyecto.
- [x] Step 9 — **Red**: aserción de reloj del presupuesto de **reflejo de un evento SSE < 1 s** (NFR4.2, T-SSE) en `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts`: se emite un evento por el `Subject` de eventos, se mide el tiempo hasta que la vista refleja el cambio (etapa activa y artefactos recargados) y se afirma que queda por debajo de 1000 ms.
- [x] Step 10 — **Red**: aserción de reloj del presupuesto de **apertura de documento < 1 s** (NFR4.2, T-DOC) en `src/app/document/document-viewer/document-viewer.component.spec.ts`: se mide el tiempo entre que se fija el input `path` y el primer render del contenido del documento, y se afirma que queda por debajo de 1000 ms.
- [x] Step 11 — **Green + documentación**: las tres aserciones en verde con el comando scoped de la unidad; `unit-test-instructions.md` documenta qué mide cada una, en qué runner y con qué umbral; `code-summary.md` registra los tiempos medidos; `traceability.json` añade las filas de NFR4.2 que cubren estos tres presupuestos. No se relaja ningún umbral: si una aserción no pasa, se investiga el componente o el servicio, nunca se sube el límite.

## Test files (MANDATORY)

- `features/pipeline.feature` — escenarios BDD de US2.1/US2.2.
- `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.spec.ts`
- `src/app/pipeline/stage-artifacts/stage-artifacts.component.spec.ts`
- `src/app/document/document-viewer/document-viewer.component.spec.ts`

## Assumptions

- Se reutilizan `ViewerDataService`/`ViewerStateService` y el runner de pruebas de U1 (TestBed/Karma + Cucumber).
- No se añaden elementos de modelo de datos nuevos; se consumen los view models de U1 (C3).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "workshop",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona afirmó un enfoque mixto (Q3 = C,B):\n  escenarios BDD antes de implementar y pruebas unitarias TDD; por eso la\n  metodología es `custom` y no una cadencia única.\n- **Cobertura**: piso obligatorio de 80 % de cobertura de líneas, verificado en\n  CI antes de integrar un cambio a `main`.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la\n  `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba,\n  y este piso explícito se suma a ella.\n- **Herramientas**: pendientes de concretar al configurar CI; `node:test`\n  (nativo en Node >= 18) es la opción base para pruebas unitarias y el runner\n  BDD se elegirá junto con el pipeline."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:9ce9fcd516a44967536019f1ad71aafdb9930b031e15e851227d2af6593fde2c",
  "contract_sha256": "sha256:95af571721358ae3cc17738ae876a60ce59c2b25df2c809b18dc79e66e84a8b5"
}
```
