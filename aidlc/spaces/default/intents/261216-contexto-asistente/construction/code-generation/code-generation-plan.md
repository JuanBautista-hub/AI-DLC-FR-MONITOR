# Plan de implementación

## Summary

- Builds: búsqueda contextual acotada por proyecto, activación explícita y fuentes visibles en el chat.
- Touches: `server/services/ai*.ts`, rutas y adaptadores de IA, componentes Angular de IA y sus pruebas; `features/`.
- Tests: escenarios BDD y al menos una prueba por cada uno de los ocho requisitos, más casos de límites y aislamiento.

## Plan

- [x] Step 1: Identificar dependencias y establecer la línea base del servidor, Angular y Cucumber sin modificar archivos previos del usuario. Comprobar que los ejecutores y configuraciones existentes funcionan. (FR1–FR5, NFR1–NFR3)
- [x] Step 2: Crear escenarios BDD ejecutables antes de implementar: activación por proyecto, búsqueda y fuentes, cambio de proyecto, aislamiento y límites. (FR1–FR5, NFR1–NFR3)
- [ ] Step 3: Escribir y ejecutar pruebas unitarias inicialmente fallidas antes del código para cada comportamiento; aplicar la secuencia acordada de BDD primero y TDD por unidad. (FR1–FR5, NFR1–NFR3)
- [x] Step 4: Implementar recuperación local acotada de fragmentos en artefactos del intent activo y CodeKB del espacio actual. Validar rutas, enlaces, archivos sensibles, límites, coincidencias y fallos recuperables; obtener las raíces en cada solicitud. (FR2, FR3, NFR1–NFR3)
- [x] Step 5: Extender la API y el stream IA para incluir contexto solo cuando esté habilitado, deduplicar adjuntos, mantener las acciones exclusivas de bloque y emitir las fuentes efectivamente enviadas. Mantener cancelación y errores. (FR1, FR2, FR4, FR5, NFR3)
- [x] Step 6: Implementar en Angular activación por proyecto con aviso, control de desactivación, fuentes por respuesta y aislamiento del historial al cambiar de proyecto. Manejar eventos de stream compatibles. (FR1, FR2, FR4, FR5)
- [x] Step 7: Ejecutar pruebas focalizadas y escenarios BDD, corregir regresiones, verificar compilación y formato de los archivos tocados; mantener configuración de ejecución existente. (FR1–FR5, NFR1–NFR3)
- [x] Step 8: Documentar cambios, evidencia y trazabilidad por requisito en los artefactos de esta etapa. (FR1–FR5, NFR1–NFR3)

## Assumptions

- Step 5: guardar la preferencia booleana por identidad de proyecto en los ajustes locales existentes para recordar la activación; no requiere una tabla nueva. (FR1)
- Step 5: el evento SSE `start` incorpora fuentes con `path` y `origin` (`manual` o `automatic`) y una señal de búsqueda sin resultados para que la interfaz pueda mostrar exactamente lo enviado. (FR4)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "express",
  "test_strategy": "minimal",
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
  "input_sha256": "sha256:c77c7f3ca666803cedcf57a5a0c0c98c9be3d1f6880d514aef6dbfba21d03098",
  "contract_sha256": "sha256:a9046e897b0b99263fa3c906c4e189b51d748605790145fe94df6c3c0d6f4cc6"
}
```
