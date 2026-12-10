# Code Generation Plan — U1 (u1-skeleton-intents)

> **Reparación (Loop-back 5, Build and Test, 2026-12-10).** Este plan se revisa en un nuevo intento tras el loop-back autorizado por la persona («Retry with fix»). Motivo: los cuatro presupuestos de latencia en el navegador (render inicial, reflejo de un evento SSE, apertura de documento y toast visible) quedaban `Unverified` porque ninguna suite mide tiempos. A U1 le tocan dos de los cuatro: **render inicial < 1 s** y **reflejo de un evento SSE < 1 s**. Se **conservan** los pasos 1–10 ya construidos y se añaden los pasos 11–13 de la reparación.

## Summary

- Builds: frontend Angular de la vista de Intents (walking skeleton) con estado real **+ las aserciones de reloj de los presupuestos de latencia que declara U1**
- Touches: `package.json`, `angular.json`, `tsconfig.json`, `src/app/**`, `features/**`, `cucumber.js`
- Tests: escenarios BDD (US1.1/US1.2) + pruebas unitarias por servicio/componente (TDD) **+ 2 aserciones de presupuesto de latencia (render inicial y reflejo SSE), en Chrome Headless**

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

## Pasos de la reparación (Loop-back 5, 2026-12-10)

- [x] Step 11 — **Red**: aserciones de reloj del presupuesto de **render inicial < 1 s** (NFR4.2, T-RENDER) en `src/app/intents/intents-view/intents-view.component.spec.ts` (o, si no existe ese spec, en `src/app/intents/intent-list/intent-list.component.spec.ts`): se mide con `performance.now()` el tiempo entre el arranque del componente y el primer render con datos, y se afirma que queda por debajo de 1000 ms. La medición se hace en el runner real (Chrome Headless), que es el motor de navegador del proyecto.
- [x] Step 12 — **Red**: aserción de reloj del presupuesto de **reflejo de un evento SSE < 1 s** (NFR4.2, T-SSE) en `src/app/intents/services/viewer-state.service.spec.ts`: se emite un evento por el `Subject` de eventos, se mide el tiempo hasta que las señales del servicio reflejan el cambio y se afirma que queda por debajo de 1000 ms.
- [x] Step 13 — **Green + documentación**: las dos aserciones en verde con el comando scoped de la unidad; `unit-test-instructions.md` documenta qué mide cada una, en qué runner y con qué umbral; `code-summary.md` registra los tiempos medidos; `traceability.json` añade las filas de NFR4.2 que cubren estos dos presupuestos. No se relaja ningún umbral: si una aserción no pasa, se investiga el componente, no se sube el límite.

## Trazabilidad historia → pasos

| Historia | Pasos |
|---|---|
| US1.1 (lista de intents) | 1, 2, 3, 4, 5, 8, 9 |
| US1.2 (detalle por etapa) | 1, 2, 3, 4, 6, 7, 8, 9 |
| NFR4.2 (presupuestos de latencia) | 11, 12, 13 |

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
  "input_sha256": "sha256:bb956bac437f9127cb2d4264bce21e5e3d70b5ca1dc4f2e328900791ca347e0e",
  "contract_sha256": "sha256:9df6f503fb4bd4d1264848a5f2f8450daf10b924c637cf47ee8c48597e1a91e4"
}
```
