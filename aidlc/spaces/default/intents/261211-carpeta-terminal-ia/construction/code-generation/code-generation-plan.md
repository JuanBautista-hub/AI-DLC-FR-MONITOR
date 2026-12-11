# Plan de generación de código

## Summary

- Builds: selector de carpeta, terminal y experiencia de IA conversacional en Angular.
- Touches: `src/app/`, `server/ai.js`, `server/` y `features/`.
- Tests: escenarios BDD, pruebas Jasmine y `node:test`; mediciones separadas de cobertura Angular y Node.

## Plan de implementación

- [x] **Step 1 — Registrar la línea base brownfield.** Ejecutar las suites existentes antes de modificar código; conservar resultados y fallos previos para compararlos con la validación final. Ref: FR1, NFR2.
- [x] **Step 2 — Verificar los runners y comandos.** Confirmar Jasmine/Karma, `node:test` y Cucumber.js existentes; mantener las configuraciones presentes salvo que una limitación reproducible impida ejecutar una prueba requerida. Ref: NFR2.
- [x] **Step 3 — Escribir primero escenarios BDD.** Añadir `features/workspace-tools.feature` y pasos TypeScript para los flujos de entrada Angular, selección de raíz, visibilidad/errores de terminal e IA con y sin documentos; ejecutar esos escenarios y registrar los fallos iniciales. Ref: FR1, FR1.1, FR1.2, FR1.3, FR1.4.
- [x] **Step 4 — Escribir pruebas unitarias antes del código.** Añadir pruebas Angular para navegación, selección/cambio de raíz, terminal disponible/no disponible, configuración IA y seguimiento conversacional; añadir pruebas de servidor para contexto de conversación con historial y petición sin archivos. Ref: FR1.1, FR1.2, FR1.3, FR1.4, NFR1.
- [x] **Step 5 — Integrar el selector de carpeta en Angular.** Añadir el servicio y la vista de selección que usan `/api/project`, `/api/fs` y `/api/root`; presentar errores y actualizar el proyecto activo después de una selección válida. Ref: FR1, FR1.1.
- [x] **Step 6 — Integrar la terminal del agente.** Añadir la vista Angular con xterm, estado de disponibilidad/error, sesión en la raíz activa, entrada, redimensionado y salida/detención mediante `/api/agent*`; no ocultar el acceso cuando el PTY no está disponible. Ref: FR1, FR1.2.
- [x] **Step 7 — Integrar IA y conversación.** Añadir configuración de proveedor/modelo, selección de documentos y análisis en streaming usando `/api/ai/*`; extender el flujo de análisis para aceptar turnos anteriores y permitir una petición sin archivos cuando sea chat general. Validar roles/tamaño de historial y mantener las claves solo en el servidor. Ref: FR1, FR1.3, FR1.4, NFR1.
- [x] **Step 8 — Verificar la integración.** Ejecutar las pruebas focalizadas, escenarios BDD, build Angular y suites existentes; corregir regresiones sin reducir el objetivo de cobertura de líneas del 80 %. Ejecutar lint y formato para los archivos tocados. Ref: FR1, FR1.1, FR1.2, FR1.3, FR1.4, NFR1, NFR2.
- [x] **Step 9 — Completar los resultados.** Crear `code-summary.md` con archivos, decisiones, resultados y toda prueba no ejecutada con su motivo; generar `traceability.json` a partir de los IDs de requisitos y enlazar cada implementación/prueba existente. Ref: FR1–FR1.4, NFR1–NFR2.
- [x] **Step 10 — Proteger la selección de documentos IA.** Mostrar una lista revisable de todos los documentos seleccionados, conservar su estado al navegar entre carpetas y permitir quitar cada selección; ocultar archivos `.env` en la interfaz y rechazarlos también en el servidor, con regresiones de ambos límites. Ref: FR1.3, NFR1.
- [x] **Step 11 — Serializar la entrada PTY.** Encolar y enviar cada fragmento de entrada en orden, esperar las escrituras aceptadas antes de detener la sesión y definir el comportamiento ante fallos; probar ráfagas y drenaje antes de stop. Ref: FR1.2.
- [x] **Step 12 — Medir cobertura Node.** Ejecutar el test runner Node con cobertura sobre todos sus archivos de prueba y actualizar el resumen con el denominador y resultado Node separados de Angular. No presentar la medición Angular como cobertura combinada ni cambiar umbrales para hacerlos pasar. Ref: NFR2.
- [x] **Step 13 — Mejorar UI y UX con Tailwind.** Corregir el encuadre y el ajuste de la terminal xterm, incluyendo sus estilos necesarios; rediseñar las vistas `/app/terminal`, `/app/ai` y `/app/project` con Tailwind, jerarquía visual coherente, controles accesibles y disposición adaptable a móvil y escritorio. Conservar sus funciones y estados de error y agregar pruebas apropiadas de las interacciones afectadas. Ref: FR1.1, FR1.2, FR1.3, FR1.4.

## Restricciones de implementación

- Angular permanece como la interfaz principal. `/legacy` puede seguir disponible, pero no es requisito para acceder a las funciones.
- Reutilizar las APIs existentes de proyecto y PTY. Modificar la API de IA solo para soportar el historial conversacional y el modo sin documentos.
- No persistir conversaciones entre recargas o reinicios; no añadir dependencias salvo que las existentes no permitan implementar una obligación aprobada.
- El umbral de 80 % de cobertura se evalúa sobre la suite completa; ninguna configuración de cobertura se rebaja para hacer pasar pruebas focalizadas.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "bugfix",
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
  "input_sha256": "sha256:b7c58cea15e3d504eb6484e5fbd0acf5a22a7570b4efa0f4ba09cc2e2b8e9aff",
  "contract_sha256": "sha256:6ed157023b297bde5d8d1d75028178070e41cf8819c74cfa4d67b38c40b0ac47"
}
```
