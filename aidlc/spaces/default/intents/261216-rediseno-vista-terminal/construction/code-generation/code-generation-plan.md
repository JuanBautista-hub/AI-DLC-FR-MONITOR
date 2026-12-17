# Plan de implementación

## Summary

- Builds: rediseño de Terminal y archivos, pestañas, lectura Markdown y protección de borradores.
- Touches: componentes y pruebas Angular de terminal, estilos compartidos, pruebas de Pipeline y escenarios BDD.
- Tests: al menos 11 pruebas orientadas a requisitos y escenarios BDD, con regresiones de navegación y protección de cambios.

## Línea base e impacto

- Angular: 483 de 485 pruebas pasan; dos fallan en `pipeline-view.component.spec.ts` por datos de fixture con `workflowOpen` falso.
- BDD: 153 de 155 escenarios pasan; falla la regla de estilos de componentes y el escenario que ejecuta los dos tests de Pipeline. El servidor pasa 114 pruebas.
- `terminal-view.component.ts`, `terminal-file.models.ts`, `terminal-agents.component.ts` y sus specs son el núcleo; afectan visor, navegación, terminal y actividad. Cambios anteriores del usuario se preservan.
- La persona solicitó corregir la base: ajustar el fixture de Pipeline y trasladar estilos de los tres componentes identificados a una hoja compartida preservando sus selectores y comportamiento. Esto afecta `src/styles.css`, los componentes de aprobaciones y terminal y sus pruebas.
- No se modifican API, base de datos ni infraestructura.
- Comparación directa con Penpot: una única fila de 48 px en escritorio muestra «Agentes y subagentes», pastilla de actividad y flecha; a continuación un separador, «Terminal», ruta abreviada y dos controles de icono para copiar ruta y abrir el menú de terminal. No mostrar la insignia «Sesión externa», una segunda línea de ruta, ni botones con texto en esa fila; conservar nombres accesibles y estados de error.
- Actualización de la maqueta: colocar «Espacio de trabajo» y la franja de agentes/terminal en una misma fila superior, inmediatamente debajo de la cabecera; retirar del diseño visible el título y subtítulo redundantes y subir la zona de archivos. Mantener un nombre accesible para la sección y adaptar a pantallas estrechas.
- Nueva revisión de Penpot: aplicar la distribución y alineaciones actuales; sustituir el texto «Cambiar Espacio Trabajo» por un icono accesible que abra un modal de confirmación reutilizable. Confirmar navega al selector; cancelar conserva la vista y sus borradores.

## Pasos

- [x] **Paso 1:** Verificar el ejecutor existente con el comando acotado de `unit-test-instructions.md`; medir y registrar la referencia reproducible del área visible antes del rediseño. [FR9]
- [x] **Paso 2:** Escribir escenarios BDD ejecutables antes de implementar para controles, pestañas, Markdown, desplazamiento y protección de cambios. [FR1–FR9, NFR1–NFR2]
- [x] **Paso 3:** Corregir las fallas de base solicitadas: fixture de Pipeline abierto cuando corresponde; trasladar estilos existentes de `approvals-panel.component.ts`, `terminal-agents.component.ts` y `terminal-view.component.ts` a `src/styles.css` sin alterar su efecto, comprobar pruebas de Pipeline y el escenario BDD de estilos. [FR8]
- [x] **Paso 4:** Corregir la sección de agentes y subagentes para que coincida con la maqueta de Penpot: franja superior compacta sin tarjeta grande, icono, contador y detalle desplegable o minimizable; conservar la indicación de actividad histórica. Escribir pruebas unitarias fallidas antes del código para distribución, expansión, errores y teclado; comprobarla visualmente frente a la maqueta. Mantener accesibles la copia de ruta y el selector de terminal. [FR1–FR3, NFR1]
- [x] **Paso 5:** Escribir pruebas unitarias fallidas de pestañas únicas, selección, cierre y decisiones de guardar, descartar o cancelar, incluidos errores y conflictos. Implementar preservando las protecciones y evitando pérdida silenciosa al recargar o cambiar de proyecto. [FR4–FR6]
- [x] **Paso 6:** Escribir pruebas unitarias fallidas de lectura Markdown segura, fuente, edición, formatos y controles existentes; implementar manteniendo las referencias, zoom, pantalla completa, IA y errores. [FR7–FR8, NFR2]
- [x] **Paso 7:** Escribir y ejecutar pruebas de navegador para comparar el mismo archivo y ventana con la referencia, desplazamiento de página y archivo y pantalla completa; ajustar distribución y repetir. [FR9]
- [x] **Paso 8:** Ejecutar escenarios BDD, pruebas acotadas y suites existentes; comprobar lint, formato, compilación y cobertura según instrucciones, sin rebajar umbrales. Registrar resultados y trazabilidad. [FR1–FR9, NFR1–NFR2]

## Notas

- No hay historias de usuario ni unidades generadas; la trazabilidad apunta a los requisitos aprobados.
- El guardado fallido conserva el archivo activo y su borrador; antes de salir o recargar se advierte mediante el mecanismo admitido por el navegador.
- La referencia antes/después no estaba disponible. La persona aprobó el 17 de diciembre de 2026 el criterio absoluto documentado en `referencia-visual.md` como sustituto verificable de la comparación histórica de FR9; la evidencia usa el mismo viewport de escritorio, archivo largo y estado de controles, sin atribuir una medición anterior inexistente.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "poc",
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
  "input_sha256": "sha256:318a3b25f4e6e202b91b1cebbd2b198c1d276f04b6c416cda0f96c7cd0e745e2",
  "contract_sha256": "sha256:1fcd0ffbe120e13e163ccb63145d5c022cdce0031bb964cb2ae3efdd2ca242c1"
}
```
