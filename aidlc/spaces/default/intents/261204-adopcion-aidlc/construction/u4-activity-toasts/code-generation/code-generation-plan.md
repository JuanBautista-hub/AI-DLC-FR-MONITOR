# Code Generation Plan — U4 (u4-activity-toasts)

## Summary

- Builds: feed de actividad + toasts Angular (US4.1, US5.1)
- Touches: `src/app/activity/**`, `src/app/shared/toast/**`, `src/app/app.routes.ts`, `features/**`
- Tests: escenarios BDD (US4.1/US5.1) + pruebas unitarias por componente (TDD)

Metodología `custom`: escenarios BDD primero; luego prueba unitaria antes de cada componente.

## Steps

- [x] Step 1 — BDD scenarios first (US4.1, US5.1): crear `features/activity.feature` con feed con actor/hora, SSE, vacío, evento ilegible, toast con nivel y ráfaga agrupada.
- [x] Step 2 — ActivityFeedComponent: TDD — prueba de estados y actor/hora, luego componente.
- [x] Step 3 — ToastComponent (CDK Overlay): TDD — prueba de niveles, cola limitada, Escape, luego componente.
- [x] Step 4 — Routing `/activity` + integración con `ViewerDataService`/`ViewerStateService` de U1.
- [x] Step 5 — BDD green + refactor.
- [x] Step 6 — Build/test config y documentación (`code-summary` + trazabilidad).

## Test files (MANDATORY)

- `features/activity.feature`
- `src/app/activity/activity-feed/activity-feed.component.spec.ts`
- `src/app/shared/toast/toast.component.spec.ts`

## Assumptions

- Reutiliza `ViewerDataService`/`ViewerStateService` de U1 y el runner de pruebas (TestBed/Karma + Cucumber).
- Sin nuevos elementos de modelo; consume `ActivityEventView` de C3.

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
