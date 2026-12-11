# Plan de generación de código

## Summary

- Builds: Tiempos transcurridos por etapa y workflow, y último archivo observado en el pipeline Angular.
- Touches: `server/aidlc.js`, contratos compartidos y componentes/tests de `src/app/pipeline/`; escenarios de `features/pipeline.feature`.
- Tests: escenarios BDD del pipeline y pruebas unitarias Angular para correlación, presentación y límites de reloj.

## Plan de trabajo

- [x] **Step 1 — Escenarios BDD antes de implementar.** Escribir escenarios Given/When/Then para etapa abierta y completada, total del workflow, marcas ausentes/ambiguas y último archivo observado versus operación explícitamente en curso. Ejecutarlos primero. Trazabilidad: FR1, FR2, FR3, FR4.
- [x] **Step 2 — Verificar runner existente.** Confirmar los runners BDD/Cucumber y Angular/Karma ya configurados, además de los comandos definidos en `unit-test-instructions.md`; no añadir dependencias ni configuración si los runners existentes bastan. Trazabilidad: NFR1.
- [x] **Step 3 — Pruebas unitarias en rojo antes de cada código.** Tras los escenarios BDD, añadir pruebas para la correlación de marcas, ciclos de vida, fechas inválidas/duplicadas, límites del reloj local, dato no disponible y seguridad de navegación; ejecutar el conjunto y registrar fallos que demuestren las carencias previas. Trazabilidad: FR1, FR2, FR3, FR4; NFR1, NFR2, NFR3.
- [x] **Step 4 — Adaptar auditoría y DTO.** Revisar la proyección del audit y transportar inicios, cierres y eventos `File` de la misma fila antes del recorte de presentación. No mezclar ejecuciones, eventos empatados o intentos ambiguos; representar datos incompletos sin inventar duraciones. Ejecutar las pruebas unitarias pertinentes antes de avanzar. Trazabilidad: FR1, FR2, FR3, FR4; NFR2.
- [x] **Step 5 — Presentar métricas y archivo en Angular.** Extender modelos, adaptadores y timeline para mostrar duración transcurrida por etapa, total desde el inicio válido y reloj local por segundo mientras siga abierto, reanclado al actualizar datos por SSE. Etiquetar claramente el tiempo transcurrido, presentar como no disponible/parcial lo no correlacionable y mostrar «Último archivo registrado» con la hora y contexto de su fila. Solo usar «Archivo en curso» ante operación explícita, correlacionada y todavía abierta. Ejecutar pruebas antes de completar el paso. Trazabilidad: FR1, FR2, FR3, FR4; NFR1, NFR2.
- [x] **Step 6 — Resumen y trazabilidad de implementación.** Registrar archivos y decisiones, resultados de pruebas ejecutadas y cualquier limitación; mapear los requisitos a archivos de implementación y pruebas. Trazabilidad: FR1–FR4, NFR1–NFR3.

## Supuestos

- Ninguno. El plan presenta como «último archivo registrado» la señal que existe hoy; el estado «Archivo en curso» requiere telemetría explícita y correlacionada, y no se simulará si la fuente actual no la provee.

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
  "input_sha256": "sha256:d8d75cce663dddee45638220a61c1a8808edb539345d7c5e3747b19a1edef414",
  "contract_sha256": "sha256:30208309efa79f1932a6a8c2c7ba810e76f95c01443b3fb7e190e35531aacfb9"
}
```
