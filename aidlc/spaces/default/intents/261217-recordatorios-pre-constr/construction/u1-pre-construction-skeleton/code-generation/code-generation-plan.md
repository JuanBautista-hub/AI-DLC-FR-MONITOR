# Code Generation Plan — u1-pre-construction-skeleton

## Summary

- Builds: walking skeleton de recordatorios opcionales de Pre-Construction (dominio, persistencia local, API HTTP + SSE nuevo y servicio/banner Angular mínimo).
- Touches: `server/infra/config.ts`, `server/services/pre-construction-reminders.ts`, `server/services/pre-construction-design.ts`, `server/routes/pre-construction-routes.ts`, `server/routes/route-adapters.ts`, `server/routes/routes.ts`, `src/app/pre-construction/**`, `src/app/app-shell/app-shell.component.ts`, `features/pre-construction.feature`, `features/steps/pre-construction.steps.ts`, `server/tests/pre-construction*.test.js`, specs Angular.
- Tests: 1 archivo de escenarios BDD, ~24 pruebas de servidor (`node:test`) y ~12 pruebas Angular (Karma/Jasmine).

## Trazabilidad de pasos

| Step | Requisitos / reglas | Capa |
|---|---|---|
| 1 | Estructura y configuración de producción | configuración |
| 2 | Verificación del runner de pruebas | pruebas |
| 3 | FR2.1–FR2.5, FR3.1–FR3.4, FR1.3, FR4.4, FR4.5 (BR2.1–BR2.7, BR3.1–BR3.5) | BDD |
| 4–5 | FR1.1–FR1.5, FR2.5, FR3.2–FR3.4, FR4.4, FR4.5 (BR1.1–BR1.5, BR2.1–BR2.7, BR3.1) | dominio / datos |
| 6–7 | FR1.5, FR4.4 (BR4.3, BR2.1, BR2.2) | lectura de artefactos |
| 8–9 | FR1.4, FR2.1, FR2.4, FR3.2, FR3.3, FR4.4, FR4.5 (BR2.3–BR2.5, BR4.1–BR4.3) | API HTTP / SSE |
| 10–11 | FR2.1–FR2.5, FR3.1–FR3.4, FR4.5 (BR2.6, BR2.7, BR3.2–BR3.5, BR4.1, BR4.2) | UI Angular mínima |
| 12 | FR1.4, NFR4, NFR5 (calidad y build) | configuración / build |
| 13 | Trazabilidad y resumen de código | documentación |

## Steps

- [x] **Step 1 — Estructura de módulos y configuración de producción.** Añadir en `server/infra/config.ts` las constantes de producción `preConstructionRemindersKey = 'preconstruction.reminders'` y `preConstructionArtifactsDir = 'inception/pre-construction'`. Crear la estructura inicial de módulos (`server/services/pre-construction-reminders.ts`, `server/services/pre-construction-design.ts`, `server/routes/pre-construction-routes.ts`, `src/app/pre-construction/models/`, `src/app/pre-construction/services/`, `src/app/pre-construction/pre-construction-banner/`) y registrar el manejador de rutas en `server/routes/route-adapters.ts` y `server/routes/routes.ts` antes de los manejadores existentes para `/api/pre-construction/...`.
- [x] **Step 2 — Verificar el runner de pruebas existente y el comando unitario.** Confirmar que `node:test` + `tsx/cjs` + `coverage-redirect.cjs`, Karma/Jasmine (`karma.conf.cjs`) y Cucumber + Gherkin (`cucumber.js`) ejecutan con los comandos registrados en `unit-test-instructions.md`; ejecutar una prueba existente de cada runner antes del primer ciclo test-first. No se requieren archivos de configuración nuevos de runner.
- [x] **Step 3 — Escenarios BDD antes de implementar (Red).** Crear `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts` con escenarios Given/When/Then en español para: valores por defecto y fusión de configuración inválida; banner «Opcional / Sugerido» con las tres acciones; copiar prompt mantiene `pending`; continuar a Construction marca `skipped` sin bloquear; no volver a recordar pide confirmación y pone `enabled: false`; `pending` → `drafted` → `approved` y vuelta `drafted` → `pending` solo si desaparece el artefacto; «No aplica» para `approved` sin artefacto o `enabled: false`/`skipped`; timeline del banner por cambio de estado del intent. Ejecutar `npx cucumber-js features/pre-construction.feature` y registrar la salida fallida (Red inicial).
- [x] **Step 4 — Pruebas unitarias de dominio (Red, TDD).** Crear `server/tests/pre-construction-reminders.test.js` con pruebas para BR1.1–BR1.5, BR2.1–BR2.7 y BR3.1: defaults y fusión campo a campo de configuración inválida (`ReminderConfiguration.scope`, `database`, `uiMockups`), validación de `database` (`enabled`, `mode`, `artifact`, `format`, `status`) y `uiMockups` (`enabled`, `mode`, `tool`, `artifact`, `externalUrl`, `status`), actualización parcial sin `status`, persistencia bajo `preconstruction.reminders`, máquina de estados y aplicabilidad por intent, y prompts exactos por herramienta. Ejecutar el comando unitario de servidor y registrar la salida fallida.
- [x] **Step 5 — Implementación del dominio y persistencia (Green).** Implementar `server/services/pre-construction-reminders.ts` con los elementos del modelo de `entities.md`: `ReminderConfiguration` (`scope`, `database`, `uiMockups`), `DatabaseReminder` (`enabled`, `mode`, `artifact`, `format`, `status`), `UiMockupsReminder` (`enabled`, `mode`, `tool`, `artifact`, `externalUrl`, `status`), `ReminderApplicability` (`intent`, `database`, `uiMockups`) y `PromptSet` (`database`, `uiMockups`). Persistir en `server/infra/db.ts` bajo `preconstruction.reminders` (sin tocar `memory.md`, `aidlc-state.md` ni `audit/`), aplicar BR1.1–BR1.5, BR2.1–BR2.7 y BR3.1. Re-ejecutar las pruebas unitarias hasta verde.
- [x] **Step 6 — Pruebas unitarias de lectura de artefactos (Red, TDD).** Crear `server/tests/pre-construction-design.test.js` para BR4.3, BR2.1 y BR2.2: lectura de `<record>/inception/pre-construction/database-schema.md` y `ui-mockups.md`, `DesignArtifact` (`path`, `kind`, `exists`, `content`), ausencia de archivo, archivo ilegible, rechazo de rutas fuera de la carpeta canónica o symlinks, y detección de aparición/desaparición. Ejecutar el comando unitario y registrar la salida fallida.
- [x] **Step 7 — Implementación de la lectura de artefactos (Green).** Implementar `server/services/pre-construction-design.ts` con `resolveSafe`/utilidades existentes, confinando las lecturas a `<record>/inception/pre-construction/` del intent seleccionado y exponiendo los `DesignArtifact` sin escritura en el árbol `aidlc/`. Re-ejecutar las pruebas hasta verde.
- [x] **Step 8 — Pruebas de integración de rutas HTTP y SSE (Red).** Crear `server/tests/pre-construction-routes.test.js` para el contrato C1/C2: `GET /api/pre-construction/reminders?intent=`, `PUT /api/pre-construction/reminders` (parcial, rechaza `status` con 400, errores RFC 9457), `POST /api/pre-construction/reminders/continue` (idempotente; 404 intent inexistente), `POST /api/pre-construction/reminders/{reminder}/disable` y `POST /api/pre-construction/reminders/{reminder}/approve` (409 en estado no válido), `GET /api/pre-construction/artifacts?intent=`, validación de mismo origen/token en HTTP, y `GET /api/pre-construction/events?intent=` (snapshot inicial `reminders` y `artifacts`, eventos, heartbeat, solo mismo origen, `Last-Event-ID` ignorado). Ejecutar el comando unitario y registrar la salida fallida.
- [x] **Step 9 — Implementación de rutas HTTP y SSE (Green).** Implementar `server/routes/pre-construction-routes.ts` y cablearlo en `route-adapters.ts`/`routes.ts`: validación de entrada, errores RFC 9457 con 400/403/404/409/500 según `contract-summary.md`, respuestas `RemindersState`/`DesignArtifacts`, stream SSE nuevo con snapshot inicial, eventos `reminders` y `artifacts` y notificación de cambios. Re-ejecutar las pruebas hasta verde.
- [x] **Step 10 — Pruebas unitarias Angular (Red, TDD).** Crear `src/app/pre-construction/models/pre-construction.models.spec.ts`, `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts` y `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts` (Karma/Jasmine): adaptación de respuestas/errores RFC 9457, timeout de 5 s y último estado válido, detección del cambio a Construction con el SSE existente, evaluación de aplicabilidad/banner, acciones copiar prompt/continuar/no volver a recordar con confirmación, agrupación de ambos recordatorios y accesibilidad/`data-testid`. Ejecutar `ng test --watch=false --include='src/app/pre-construction/**/*.spec.ts'` y registrar la salida fallida.
- [x] **Step 11 — Implementación Angular mínima (Green).** Crear `src/app/pre-construction/models/pre-construction.models.ts` (tipos `ReminderKey`, `ReminderStatus`, `ReminderTool`, `ApplicabilityState`, `DesignArtifact`, `ReminderConfiguration`, `Applicability`, `Prompts`, `RemindersState`, `DesignArtifacts`, `Problem`), `src/app/pre-construction/services/pre-construction-reminders.service.ts` (señales `configuration`, `applicability`, `prompts`, `loading`, `error`, `bannerVisible`; métodos `load(intentSlug)`, `copyPrompt`, `continueToConstruction`, `disableReminder`, `approveReminder`; consumo HTTP + SSE nuevo y estado/SSE existente del visor) y `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts` (etiqueta «Opcional / Sugerido», agrupación y tres acciones con la confirmación de proyecto, accesibilidad y `data-testid`). Integrar el banner en `src/app/app-shell/app-shell.component.ts` y actualizar `src/app/app-shell/app-shell.component.spec.ts` si corresponde; re-ejecutar las pruebas Angular hasta verde y los escenarios BDD del Step 3 hasta verde.
- [x] **Step 12 — Configuración de entorno y build.** Verificar `npm run build:server`, `npm run build:app`, ESLint y Prettier sobre los archivos nuevos/modificados (respetando `.prettierrc.json`), sin relajar ningún umbral de cobertura. No se añaden artefactos de despliegue nuevos.
- [x] **Step 13 — Documentación y trazabilidad.** Crear `code-summary.md`, `source-manifest.json` con todas las rutas de código y pruebas creadas/modificadas por esta unidad, y `traceability.json` con cada `BRx.y`/FR asignado y su archivo de implementación o prueba como target; registrar pruebas escritas y no ejecutadas si las hubiera y cualquier desviación del plan.

## Test files (resumen)

- [x] BDD: `features/pre-construction.feature`, `features/steps/pre-construction.steps.ts`
- [x] Servidor: `server/tests/pre-construction-reminders.test.js`, `server/tests/pre-construction-design.test.js`, `server/tests/pre-construction-routes.test.js`
- [x] Angular: `src/app/pre-construction/models/pre-construction.models.spec.ts`, `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts`, `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts`
- [x] Configuración de pruebas: reutilizar `cucumber.js`, `karma.conf.cjs` y `package.json`; sin archivos de configuración nuevos de runner.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "refactor",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona confirmó el baseline en la entrevista (Q1 = A) y la postura mixta heredada de la corrección del equipo —escenarios BDD antes de implementar y pruebas unitarias TDD por unidad—; por eso la metodología sigue siendo `custom` y no una cadencia única.\n- **Cobertura**: piso de 80 % de líneas, sin cambios. La entrevista preguntó si se ajustaba o relajaba el piso (Q2 = B) y la persona respondió que se mantiene el 80 % y se corrige el CI (Q4 = A). El piso sigue siendo obligatorio antes de integrar un cambio a `main`.\n- **CI**: el pipeline debe verificar la cobertura de 80 % de líneas en **Angular y en el servidor**, y ejecutar lint/formato (ESLint + Prettier) como paso obligatorio antes de integrar. El workflow actual no lo cumple —`ci.yml` no ejecuta `test:server:coverage`, no fija umbral de cobertura para la app Angular ni corre `npm run lint` ni `format:check`—, así que este intent corrige el CI para que ambos gates sean efectivos, no solo declarados.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.\n- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato.\n- **Tres niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`) y unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas.\n- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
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
  "input_sha256": "sha256:e525324bbd7c9ddc46e2544ce5a1d26c11448cee7908567b5da15acb730e0da7",
  "contract_sha256": "sha256:be38aefc0ad22450569a2c47e723fb597b3c8c85354a5cedb4362cad6ae918cd"
}
```
