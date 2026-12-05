# Code Generation Plan — U1 (u1-skeleton-intents)

## Summary

- Builds: frontend Angular de la vista de Intents (walking skeleton) con estado real
- Touches: `package.json`, `angular.json`, `tsconfig.json`, `src/app/**`, `features/**`, `cucumber.js`
- Tests: escenarios BDD (US1.1/US1.2) + pruebas unitarias por servicio/componente (TDD)

Metodología `custom`: primero los escenarios BDD (Given/When/Then) antes de implementar; después, para cada unidad de código, la prueba unitaria TDD antes del código.

## Steps

- [x] Step 1 — Project structure and production configuration skeleton: crear el scaffold Angular standalone (package.json con scripts, angular.json, tsconfig.json, src/main.ts, index.html) y el shell mínimo.
- [x] Step 2 — BDD scenarios first (US1.1, US1.2): escribir `features/intents.feature` con Given/When/Then para estado real, SSE, vacío, intent ilegible y conflicto estado/audit; configurar `cucumber.js` y el runner BDD. (Ejecutable antes de implementar.)
- [x] Step 3 — ViewerDataService (ACL HTTP/SSE): TDD — prueba unitaria de adaptación de `/api/*` y `/api/events` a view models, luego implementación.
- [x] Step 4 — ViewerStateService (signals): TDD — prueba de estado (`intents`, `selected`, `loading`, `error`) y actualización por eventos, luego implementación.
- [x] Step 5 — IntentListComponent: TDD — prueba de render de estados (vacío/carga/éxito/error/parcial), luego componente.
- [x] Step 6 — IntentDetailComponent: TDD — prueba de progreso por etapa y etapa activa, luego componente.
- [x] Step 7 — AppShellComponent + routing (`/intents`): pestañas y router-outlet.
- [x] Step 8 — Integración SSE y reconciliación (audit gana) con `deriveLive` del backend; estados finales.
- [x] Step 9 — Run BDD green + refactor: ejecutar escenarios y pruebas unitarias; ajustar sin cambiar el comportamiento.
- [x] Step 10 — Build/CI config y documentación: script de build (`ng build`) y de test; `code-summary` y trazabilidad.

## Trazabilidad historia → pasos

| Historia | Pasos |
|---|---|
| US1.1 (lista de intents) | 1, 2, 3, 4, 5, 8, 9 |
| US1.2 (detalle por etapa) | 1, 2, 3, 4, 6, 7, 8, 9 |

## Test files (MANDATORY)

- `features/intents.feature` — escenarios BDD de US1.1/US1.2.
- `cucumber.js` — configuración del runner BDD.
- `src/app/intents/services/viewer-data.service.spec.ts`
- `src/app/intents/services/viewer-state.service.spec.ts`
- `src/app/intents/intent-list/intent-list.component.spec.ts`
- `src/app/intents/intent-detail/intent-detail.component.spec.ts`

## Assumptions

- Se usa el runner de pruebas de Angular (Karma/Jasmine) para componentes y servicios, y Cucumber.js para BDD; `node:test` queda para lógica pura del backend. Este ajuste responde al hallazgo de que `node:test` no cubre componentes Angular.
- La app se sirve desde el backend existente (build Angular estático); no se cambia el backend salvo lo necesario para servir `index.html`/assets.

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
