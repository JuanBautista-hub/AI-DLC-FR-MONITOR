# Plan de implementación

## Summary

- Builds: panel de archivos y edición segura junto a la terminal.
- Touches: `src/app/terminal/`, servicios de documentos y archivos en `server/`, pruebas y escenarios BDD.
- Tests: escenarios BDD, regresión de conflictos y 5–8 pruebas por componente afectado, más integración en límites clave.

## Pasos

- [x] Step 1: Identificar los puntos existentes de selección del visor, terminal, edición, autorización, watcher y eventos de herramientas; conservar sus contratos y configurar únicamente lo necesario. FR1–FR6, NFR1–NFR2.
- [x] Step 2: Comprobar los ejecutores existentes y los comandos específicos documentados en `unit-test-instructions.md` antes de crear pruebas. NFR3.
- [x] Step 3: Escribir primero escenarios BDD ejecutables para selección, ausencia de archivo, acciones, conflictos, copia y restricciones; incluir regresión de pérdida de cambios. FR1–FR6, NFR1.
- [x] Step 4: Escribir pruebas unitarias antes del código para acceso a archivos, rutas prohibidas, enlaces, contenido binario y operaciones condicionadas por la versión; implementar y ejecutar las pruebas. FR4–FR6, NFR1–NFR2.
- [x] Step 5: Escribir pruebas antes del código para selección y seguimiento de archivos de sesión, fuentes verificables de eventos y ausencia de atribución; implementar integración sin atribuir cambios del watcher por sí solos. FR1.
- [x] Step 6: Escribir pruebas antes del código para el panel Angular y sus estados, interacción con la selección del visor, acciones existentes y resolución de conflictos; implementar el panel y controles accesibles con `data-testid`. FR1–FR5.
- [x] Step 7: Ejecutar los escenarios y pruebas de integración de límites clave, corregir fallos y preservar los cambios locales ante errores. FR1–FR6, NFR1–NFR2.
- [x] Step 8: Verificar compilación, suite existente, lint y formato; comprobar cobertura global sin reducir umbrales y documentar resultados y trazabilidad. NFR3.

- [x] Step 9: Añadir escenarios BDD y pruebas antes de cada corrección. FR4–FR5: ante desaparición o renombrado al guardar o cambiar de archivo, conservar el borrador y permitir copiar a un destino distinto validado sin recrear el original.
- [x] Step 10: FR1: conservar historial por proyecto, espacio e intent al rotar la clave PTY, aislar cambios de contexto y limpiar al cerrar o reiniciar el espacio.
- [x] Step 11: FR1: observar fechas de archivos ya atribuidos, reordenar por modificación y publicar por SSE en menos de un segundo sin incorporar archivos de terceros.
- [x] Step 12: FR1: integrar el complemento sin perder configuración heredada ni duplicarlo, mostrar fallos de activación y verificar el recorrido de una edición hasta la lista. Verificar compilación, pruebas y formato de los cambios.

## Riesgos aceptados en requisitos

La revisión de requisitos registró R-01 a R-04 como riesgos aceptados. La implementación debe evitar sobrescribir el original al guardar una copia, respetar las restricciones existentes y comunicar cualquier límite de atribución o selección que no pueda resolverse con las fuentes disponibles.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "bugfix",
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
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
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
  "input_sha256": "sha256:0719453c64ff5eecef498b172ea01108adb42ac103d368d570623d69edaf1585",
  "contract_sha256": "sha256:384e85310f44fee0c5a2663569a7e60267b28b8721622bc7a16f428b4211e565"
}
```
