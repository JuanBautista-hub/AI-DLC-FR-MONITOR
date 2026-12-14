# Plan de generación de código — U6: acciones de IA

## Summary

- Builds: acciones Preguntar IA y Resumir por bloque integradas con el asistente existente.
- Touches: `src/app/` y pruebas de Angular/BDD; se reutilizan el asistente y C4 existentes.
- Tests: escenarios BDD, 5–8 pruebas unitarias por componente y pruebas de integración de los límites clave.

## Orden de implementación

1. [x] **Verificar la configuración de pruebas y el comando de unidad.** Confirmar Angular/Karma/Jasmine y el ejecutor Cucumber existentes; usar los comandos unitarios exactos de `unit-test-instructions.md`.
2. [x] **Definir escenarios BDD antes de implementar.** Describir en español Preguntar IA y Resumir con bloque, envío explícito, streaming, error/cancelación y proveedor no configurado. Ejecutar los escenarios y guardar el resultado fallido antes de implementar el comportamiento.
3. [x] **Prueba unitaria TDD de `AiActionsService`.** Cubrir instantánea inmutable, identificador por acción, rechazo de una segunda acción durante streaming, reintento con nuevo identificador y descarte de eventos tardíos; escribir y ejecutar pruebas fallidas antes del código.
4. [x] **Implementar `AiActionsService` y su modelo `AiAction`.** Añadir la integración de intención con el asistente existente; mantener la propiedad de conversación y procesamiento C4 en `AiViewComponent`, sin sesión paralela ni cambios al endpoint.
5. [x] **Prueba unitaria TDD de la adaptación a C4 y del consumo SSE.** Verificar `prompt` con el texto del bloque, `paths: []`, `history: []`, token existente y estados `start`/`delta`/`done`/`error`/`aborted`/cierre prematuro; primero añadir y ejecutar pruebas fallidas.
6. [x] **Implementar la adaptación y el ciclo de vida del stream.** Actualizar la interfaz existente para mostrar fragmentos, estados incompletos, cancelación y reintento; agrupar deltas a un máximo de una actualización por frame y no aplicar eventos tardíos.
7. [x] **Pruebas de integración Angular de la frontera con el asistente.** Comprobar carga diferida, consumo único de la intención, conservación al cerrar el flotante y ausencia de segunda petición activa.
8. [x] **Completar y ejecutar escenarios BDD.** Verificar que la persona inicia el envío, que Preguntar espera su pregunta y que Resumir usa la instrucción de resumen, sin adjuntar ruta, historial ni selección previa.
9. [x] **Verificar privacidad y accesibilidad.** Probar que bloque/respuesta se representan como texto seguro, que no se filtran contenidos ni credenciales en logs, y que el flujo de teclado, foco, `role=status` y `role=alert` cumplen el diseño.
10. [x] **Verificar rendimiento y calidad.** Ejecutar la prueba determinista de 500 líneas/5 segundos a 1024 px (menos de 3 segundos hasta el encabezado y deltas antes de `done`), los comandos unitarios de esta unidad y las comprobaciones aplicables de CI; no modificar C4 ni el servidor.
11. [x] **Documentar resumen y trazabilidad.** Registrar archivos, decisiones, resultados y pruebas no ejecutadas en `code-summary.md`; producir `traceability.json` para los criterios asignados a U6.

## Trazabilidad de pasos

| Paso | Historia / requisito |
|---|---|
| 2, 5–9 | US3.2; AC3.2.1; FR3.2 |
| 3–8 | NFR1.1, NFR2.1, NFR3.1, NFR6.1 |
| 4, 6 | C4 consumido sin cambios; C5 `AiAction` propiedad de U6 |
| 9–10 | NFR2.1, NFR3.1, NFR6.1 y piso de cobertura/CI del proyecto |

## Supuestos

- Ninguno. No se añaden entidades, campos persistidos, endpoints ni cambios de esquema; se reutilizan C4 y el asistente existentes.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "feature",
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
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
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
  "input_sha256": "sha256:41dcd72d3ef1041c6b980be2124392c8a1417883fffe71d73a4dac48909c0bea",
  "contract_sha256": "sha256:0f3707b5bc4bde18fda5b4cf1a2dbe8e3fec4c4a4b01e1e5185a6a17c012ca2c"
}
```
