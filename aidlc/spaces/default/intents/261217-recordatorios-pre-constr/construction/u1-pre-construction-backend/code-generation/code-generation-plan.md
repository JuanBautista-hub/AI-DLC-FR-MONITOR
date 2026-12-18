# Plan de generación de código — `u1-pre-construction-backend`

## Summary

- Builds: exigir token de sesión también en el stream SSE dedicado C2.
- Touches: `server/routes/pre-construction-routes.ts` y sus pruebas de rutas; el resto de los servicios backend se conserva.
- Tests: BDD de Pre-Construction existente y suites `node:test` del servicio de recordatorios, lector de artefactos y rutas.

## Contexto y límites

U1 ya tiene servicios de dominio/lectura y endpoints C1/C2 en el workspace, junto con suites de pruebas. El contrato aprobado ahora exige que C2 valide mismo origen y `x-viewer-token`; actualmente la ruta SSE solo valida mismo origen. El cambio de este plan es acotado a la autorización del endpoint y sus pruebas. La migración del cliente de EventSource a streaming con `fetch` pertenece a U2.

No se agrega modelo persistido, campo, tabla, archivo de configuración ni endpoint. Se conserva el contrato C1 aprobado, incluido el riesgo R-01 aceptado en su gate.

## Pasos

- [x] **Step 1 — Baseline:** ejecutar el build de servidor y las tres suites `node:test` de U1 sin modificar código; registrar cualquier fallo preexistente. Los escenarios BDD existentes ya cubren los flujos funcionales y no se modifican en este cambio de autorización de transporte.
- [x] **Step 2 — Prueba primero:** actualizar las pruebas de rutas para que la conexión SSE válida envíe `x-viewer-token`, y agregar regresiones de token ausente/incorrecto y origen inválido. Ejecutar las pruebas de ruta y comprobar que las nuevas regresiones fallan por el motivo esperado.
- [x] **Step 3 — Autorización C2:** cambiar `openEventStream` para usar la misma validación de origen y token de sesión que C1; devolver `403` RFC 9457 antes de abrir la conexión cuando falle la autorización. Mantener snapshots, heartbeat, `Last-Event-ID` aceptado y los eventos actuales.
- [x] **Step 4 — Regresión y build:** ejecutar las tres suites server de U1 y `npm run build:server`; corregir solo fallos introducidos por este cambio.
- [x] **Step 5 — Handoff:** generar `code-summary.md`, `traceability.json` y `source-manifest.json` con las rutas modificadas por U1.

## Traceabilidad del plan

| Paso | Artefacto/contrato | Trazabilidad |
|---|---|---|
| 2–4 | C2, stream SSE autenticado | NFR3, BR1.9 |
| 2–4 | Problema RFC 9457 para autorización fallida | NFR4, BR1.10 |
| 4 | Snapshot inicial/eventos y comportamiento de recordatorios | FR1.1–FR1.5, FR4.4; BR1.1–BR1.8 |

## Límites de prueba

- Se mantiene el uso de `node:test`; no hace falta una nueva configuración de runner.
- Las pruebas verifican la ruta real y usan los archivos de test ya existentes de U1.
- No se cambia el umbral global de cobertura. Build and Test verifica el piso de 80 % con la suite ensamblada del proyecto.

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
