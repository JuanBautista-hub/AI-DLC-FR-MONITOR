# Code Generation Plan — u2-pre-construction-banner

## Summary

- Builds: experiencia completa del servicio Angular de estado/ACL y del banner no intrusivo de recordatorios opcionales de Pre-Construction (U2).
- Touches: `src/app/pre-construction/services/pre-construction-reminders.service.ts`, `src/app/pre-construction/models/pre-construction.models.ts`, `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts`, `src/app/app-shell/app-shell.component.ts`, specs de `src/app/pre-construction/**`, `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts`.
- Tests: escenarios BDD de la experiencia completa del banner, specs Angular del servicio y del componente (Karma/Jasmine) y actualización de `app-shell.component.spec.ts` si hace falta.

## Trazabilidad de pasos

| Step | Requisitos / reglas | Capa |
|---|---|---|
| 1 | Verificación del runner de pruebas | pruebas |
| 2 | FR2.1–FR2.5, FR3.1–FR3.3, FR4.4, FR4.5 | BDD |
| 3–4 | FR2.1–FR2.5, FR3.1–FR3.3, FR4.4, FR4.5 (contratos C1, C2 y C3) | servicio Angular / ACL |
| 5–6 | FR2.2–FR2.5, FR3.1–FR3.3, FR4.5 (NFR1, NFR2, NFR5) | componente banner / shell |
| 7 | NFR5, NFR6 (calidad y build) | configuración / build |
| 8 | Trazabilidad y resumen de código | documentación |

## Steps

- [x] **Step 1 — Verificar el runner de pruebas existente y el comando unitario.** Confirmar que Karma/Jasmine (`karma.conf.cjs`) y Cucumber + Gherkin (`cucumber.js`) ejecutan con los comandos registrados en `unit-test-instructions.md`; ejecutar una prueba existente de cada runner antes del primer ciclo test-first (`src/app/pre-construction/models/pre-construction.models.spec.ts` y `features/pre-construction.feature`). No se requieren archivos de configuración nuevos de runner.
- [x] **Step 2 — Escenarios BDD de la experiencia completa del banner (Red).** Ampliar `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts` con escenarios Given/When/Then en español que ejerciten el flujo real del servicio y del banner (con dobles de `HttpClient`/`EventSource`/portapapeles/confirmación): banner único con etiqueta «Opcional / Sugerido» agrupando ambos recordatorios; «Copiar prompt para la IA» copia el prompt por herramienta (incluido Excalidraw) y mantiene `pending`; «Continuar a Construction» marca `skipped` y no bloquea; «No volver a recordar en este intent» pide confirmación de proyecto y pone `enabled: false`; prompts exactos por herramienta; transición limpia sin avisos cuando no hay aplicables `pending`; cambio de intent sin modificar el estado persistido; error no intrusivo con reintentar. Ejecutar `npx cucumber-js features/pre-construction.feature` y registrar la salida fallida (Red inicial).
- [x] **Step 3 — Pruebas unitarias del servicio Angular (Red, TDD).** Ampliar `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts` con pruebas para: carga y ACL de `GET /reminders` y `GET /artifacts` por intent; traducción de `application/problem+json` a `Problem`; timeout de 5 s conservando el último estado válido; suscripción SSE nueva con snapshot inicial y eventos `reminders`/`artifacts`; reconexión con backoff exponencial y señal de estado de conexión; detección del cambio a Construction con el estado/SSE existente del visor; `bannerVisible` solo con `enabled: true`, `status: pending` y aplicabilidad `applies`; acciones `copyPrompt`, `continueToConstruction`, `disableReminder`, `approveReminder` (incluido 409 en estado no válido); descarte de respuestas/eventos obsoletos al cambiar de intent y al re-cargar. Ejecutar el comando Angular de la unidad y registrar la salida fallida.
- [x] **Step 4 — Implementación del servicio Angular completo (Green).** Completar `src/app/pre-construction/services/pre-construction-reminders.service.ts` y, si hace falta, `src/app/pre-construction/models/pre-construction.models.ts`: señales y métodos del contrato C3 (`configuration`, `applicability`, `prompts`, `databaseArtifact`, `uiMockupsArtifact`, `bannerVisible`, `loading`, `error`; `load`, `copyPrompt`, `continueToConstruction`, `disableReminder`, `approveReminder`), estado de conexión SSE (`connected`/`reconnecting`) con backoff exponencial implementado en el cliente (sin depender del `retry` fijo de `EventSource`), suscripción al estado/SSE existente del visor para la transición a Construction, guardas de obsolescencia por intent y errores no bloqueantes. Re-ejecutar las pruebas Angular hasta verde.
- [x] **Step 5 — Pruebas unitarias del banner y del shell (Red, TDD).** Ampliar `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts` y `src/app/app-shell/app-shell.component.spec.ts` con pruebas para: etiqueta «Opcional / Sugerido»; agrupación de ambos recordatorios con acciones individuales de copiar prompt y acción común «Continuar a Construction»; confirmación en la propia UI (sin `window.confirm` bloqueante) para «No volver a recordar en este intent» con Confirmar/Cancelar; cancelar no llama a la API; confirmación accesible al copiar; error no intrusivo con «Reintentar»; accesibilidad por teclado, foco visible, estado no solo por color y `data-testid` en elementos interactivos; integración en `AppShellComponent` sin bloquear la navegación; carga del intent seleccionado. Ejecutar el comando Angular de la unidad y registrar la salida fallida.
- [x] **Step 6 — Implementación del banner y del shell (Green).** Completar `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts` (etiqueta, agrupación, acciones, confirmación de proyecto accesible y no bloqueante, confirmación de copiado, estado de conexión, error con reintentar, `aria-live`, foco visible y `data-testid`) e integrar/ajustar `src/app/app-shell/app-shell.component.ts` si hace falta (sin bloquear la navegación ni la transición). Re-ejecutar las pruebas Angular y los escenarios BDD hasta verde.
- [x] **Step 7 — Configuración de entorno y build.** Verificar `npm run build:app`, `npm run build:server`, ESLint y Prettier (respetando `.prettierrc.json`) sobre los archivos nuevos/modificados, sin relajar ningún umbral de cobertura. No se añaden artefactos de despliegue nuevos ni dependencias.
- [x] **Step 8 — Documentación y trazabilidad.** Crear `code-summary.md`, `source-manifest.json` con todas las rutas de código y pruebas creadas/modificadas por esta unidad, y `traceability.json` con cada `FR` asignado y su archivo de implementación o prueba como target; registrar pruebas escritas y no ejecutadas si las hubiera y cualquier desviación del plan (los escribe el orquestador).

## Test files (resumen)

- [x] BDD: `features/pre-construction.feature`, `features/steps/pre-construction.steps.ts`
- [x] Angular: `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts`, `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts`, `src/app/app-shell/app-shell.component.spec.ts`

## Testing Contract (resumen)

- **Metodología**: `custom` — primero escenarios BDD (Given/When/Then) antes de implementar; por cada unidad, la prueba unitaria antes del código (TDD).
- **Estrategia**: Standard — 5-8 pruebas por componente, unitarias + integración en fronteras clave; mantener la suite existente en verde.
- **Cobertura**: piso de 80 % de líneas en app Angular y servidor, verificado por Build and Test sobre la suite completa; no se relajan umbrales.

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
