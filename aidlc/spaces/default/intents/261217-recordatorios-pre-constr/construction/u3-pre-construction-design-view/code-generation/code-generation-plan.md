# Code Generation Plan — u3-pre-construction-design-view

## Summary

- Builds: vista/pestaña opcional «Diseño (Pre-Construction)» con renderizado Mermaid `erDiagram` (SVG con zoom/pan y fallback a código), enlace externo validado, estados vacíos/error/«No aplica», «marcar aprobado» y ruta perezosa `/design`; además, aísla los hooks BDD de Pre-Construction para que no contaminen escenarios ajenos.
- Touches: `src/app/pre-construction/design-view/**`, `src/app/pre-construction/mermaid-renderer/**`, `src/app/pre-construction/models/pre-construction.models.ts`, `src/app/app.routes.ts`, `src/app/app-shell/app-shell.component.ts` y sus specs, `features/pre-construction.feature`, `features/steps/pre-construction.steps.ts`, `features/design-view.feature`, `features/steps/design-view.steps.ts`.
- Tests: 2 archivos de escenarios BDD con sus hooks aislados por etiqueta, ~10 pruebas Angular del renderer Mermaid, ~12 pruebas Angular de la vista y actualización de `app-shell.component.spec.ts`.

## Trazabilidad de pasos

| Step | Requisitos / reglas | Capa |
|---|---|---|
| 1 | Verificación del runner de pruebas | pruebas |
| 2 | FR4.1–FR4.5 (NFR1, NFR2, NFR3, NFR5) | BDD |
| 3–4 | FR4.1, FR4.4 (renderer Mermaid y vista) | pruebas Angular |
| 5–6 | FR4.1–FR4.5 (NFR1, NFR2, NFR3, NFR5) | UI Angular / ruta / shell |
| 7 | NFR5, NFR6 (calidad y build) | configuración / build |
| 8 | Trazabilidad y resumen de código | documentación |
| 9 | NFR5 (suite BDD completa en verde) | pruebas BDD |

## Steps

- [x] **Step 1 — Verificar el runner de pruebas existente y el comando unitario.** Confirmar que Karma/Jasmine (`karma.conf.cjs`) y Cucumber + Gherkin (`cucumber.js`) ejecutan con los comandos registrados en `unit-test-instructions.md`; ejecutar una prueba existente de cada runner antes del primer ciclo test-first (`src/app/pre-construction/models/pre-construction.models.spec.ts` y `features/pre-construction.feature`). No se requieren archivos de configuración nuevos de runner.
- [x] **Step 2 — Escenarios BDD de la vista de Diseño (Red).** Crear `features/design-view.feature` y `features/steps/design-view.steps.ts` con escenarios Given/When/Then en español que ejerciten `DesignView`, `MermaidRenderer` y la integración con el servicio de recordatorios (con dobles de servicio/DOM/mermaid): sección de base de datos con bloque `erDiagram` renderizado como SVG y con zoom/pan; fallback a código fuente para bloque no `erDiagram` o inválido; contenido de `ui-mockups.md` con enlace externo solo si `externalUrl` es `http`/`https` válida y con `noopener noreferrer`; estados vacíos por sección; etiqueta «No aplica» según `applicability`; acción de marcar aprobado (drafted → approved, 409 en pending/skipped); cambio de intent sin modificar el estado persistido; fallo de una sección sin romper la otra. Ejecutar `npx cucumber-js features/design-view.feature` y registrar la salida fallida (Red inicial).
- [x] **Step 3 — Pruebas unitarias de MermaidRenderer (Red, TDD).** Crear `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.spec.ts` (Karma/Jasmine): render de bloque `erDiagram` con éxito → SVG; bloque no `erDiagram` → fallback a código fuente; bloque `erDiagram` inválido (render lanza error) → fallback sin romper; zoom (acercar/alejar/restablecer con límites), pan y estado de zoom accesible; controles por teclado con `aria-label`, foco visible y `data-testid`; cambio de `source` re-renderiza. Ejecutar el comando Angular de la unidad y registrar la salida fallida.
- [x] **Step 4 — Pruebas unitarias de DesignView, ruta y shell (Red, TDD).** Crear `src/app/pre-construction/design-view/design-view.component.spec.ts` y ampliar `src/app/app-shell/app-shell.component.spec.ts` si hace falta: secciones «Base de datos» y «Mockups» desde las señales de `PreConstructionRemindersService`; estados cargando / vacío / error con reintento / «No aplica»; render de bloques mermaid extraídos de `database-schema.md`; contenido de `ui-mockups.md` y enlace externo validado (`http`/`https`, `target="_blank"`, `rel="noopener noreferrer"`, sin enlace con `javascript:` o vacío); acción «Marcar como aprobado» (`approveReminder`, estado `approved`, error no intrusivo ante 409); cambio de intent/eventos del servicio; aislamiento de fallos por sección; ruta perezosa `/design` y pestaña «Diseño» en el shell. Ejecutar el comando Angular de la unidad y registrar la salida fallida.
- [x] **Step 5 — Implementación de MermaidRenderer (Green).** Crear `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.ts`: carga del asset vendor `/vendor/mermaid.js` (servido por el servidor existente desde `node_modules/mermaid/dist/mermaid.min.js`), render asíncrono de bloques `erDiagram` a SVG, detección de `erDiagram`, fallback a código fuente ante bloque no `erDiagram` o error de render, zoom/pan accesibles y `data-testid`. Re-ejecutar las pruebas Angular hasta verde.
- [x] **Step 6 — Implementación de DesignView, ruta `/design` y pestaña «Diseño» (Green).** Crear `src/app/pre-construction/design-view/design-view.component.ts` (secciones «Base de datos» y «Mockups», estados cargando/vacío/error/«No aplica», extracción de bloques mermaid, enlace externo validado, acción de aprobar y errores no intrusivos con reintento); añadir la ruta perezosa `/design` en `src/app/app.routes.ts` y la pestaña «Diseño» en `src/app/app-shell/app-shell.component.ts` (sin alterar las pestañas existentes); usar solo `PreConstructionRemindersService` (contrato C3) como fuente de datos; si hace falta, añadir funciones puras de apoyo en `src/app/pre-construction/models/pre-construction.models.ts`. Re-ejecutar las pruebas Angular y los escenarios BDD hasta verde.
- [x] **Step 7 — Configuración de entorno y build.** Verificar `npm run build:app`, `npm run build:server`, ESLint y Prettier (respetando `.prettierrc.json`) sobre los archivos nuevos/modificados, sin relajar ningún umbral de cobertura. No se añaden dependencias, configuraciones de runner ni artefactos de despliegue nuevos.
- [x] **Step 8 — Documentación y trazabilidad.** Crear `code-summary.md`, `source-manifest.json` con todas las rutas de código y pruebas creadas/modificadas por esta unidad, y `traceability.json` con cada `FR`/`NFR` asignado y su archivo de implementación o prueba como target; registrar pruebas escritas y no ejecutadas si las hubiera y cualquier desviación del plan (los escribe el orquestador).
- [x] **Step 9 — Aislar los hooks BDD de Pre-Construction.** Etiquetar `features/pre-construction.feature` con `@pre-construction` y `features/design-view.feature` con `@design-view`, y limitar sus hooks `Before`/`After` en `features/steps/pre-construction.steps.ts` y `features/steps/design-view.steps.ts` a esas etiquetas para que no sustituyan `fetch`, `EventSource`, `DOMParser`, `XMLSerializer` ni `mermaid` en escenarios ajenos; ejecutar `npx cucumber-js` y confirmar que los 14 escenarios de `windows-terminal` e `history-diff` dejan de recibir respuestas 200 simuladas.

## Test files (resumen)

- [ ] BDD: `features/pre-construction.feature`, `features/steps/pre-construction.steps.ts`, `features/design-view.feature`, `features/steps/design-view.steps.ts`
- [ ] Angular: `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.spec.ts`, `src/app/pre-construction/design-view/design-view.component.spec.ts`, `src/app/app-shell/app-shell.component.spec.ts`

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
