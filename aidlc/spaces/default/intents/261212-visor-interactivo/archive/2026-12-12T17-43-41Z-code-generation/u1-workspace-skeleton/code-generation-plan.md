# Code Generation Plan — u1-workspace-skeleton

## Summary

- Builds: el walking skeleton del workspace (render seguro, índice H1–H6 con salto, Previa/Raw) sobre el visor Angular existente.
- Touches: `src/app/workspace/**` (nuevo), `src/app/document/models/document-view.models.ts`, `src/app/app.routes.ts`.
- Tests: ~24 pruebas unitarias (servicios y componentes) en `src/app/workspace/**/*.spec.ts` + 4 casos nuevos en `document-view.models.spec.ts`.

> **Deviation from tech-stack-decisions**: se reutiliza el `renderMarkdown` ya sanitizado del proyecto (sin dependencias nuevas) en lugar de añadir `marked`+`DOMPurify`; se le añade `id` a los encabezados. Motivo: mantener el walking skeleton compilable/testeable sin `npm install` de red y no duplicar el dueño del render. Ver `code-summary.md`.

## Trazabilidad plan → historia

| Paso | Stories |
|------|---------|
| 1 Models | US1.1 |
| 2 Heading ids | US1.1 |
| 3 MarkdownRenderService | US2.1, US5.2 |
| 4 ArtifactAnalyzerService | US1.1 |
| 5 OutlinePanel | US1.1 |
| 6 ContentView (Previa/Raw) | US2.1 |
| 7 WorkspaceView | US1.1, US2.1 |
| 8 Ruta | US1.1 |
| 9 Tests | US1.1, US2.1, US5.2 |
| 10 Build | — |

## Implementación (orden TDD para testables)

- [x] Step 1: `src/app/workspace/models/workspace.models.ts` — tipo `Section { id, title, level, line }` y `slugifyHeading(text)` (minúsculas, sin acentos, `-`, dedupe por ordinal). Source: US1.1 / AC1.1.1.
- [x] Step 2: `src/app/document/models/document-view.models.ts` — añadir `id` a `<h1..h6>` usando `slugifyHeading` + nivel + ordinal; no cambia la seguridad (sigue escapando). Source: AC1.1.1, AC5.2.1.
- [x] Step 3: `src/app/workspace/services/markdown-render.service.ts` — `render(md): { html }` con caché por SHA-256 del contenido (Web Crypto `crypto.subtle.digest`) + longitud; `angular.isPlatformBrowser` no requerido. Source: US2.1, NFR1.2.
- [x] Step 4: `src/app/workspace/services/artifact-analyzer.service.ts` — `headings(md): Section[]` parseando líneas `#{1,6} ` (sin fence ni blockquote), clave estable. Source: AC1.1.1, AC1.1.2.
- [x] Step 5: `src/app/workspace/outline-panel/outline-panel.component.ts` + `.html` — lista con sangría por nivel, estado vacío, emit `jumpTo`. `data-testid`. Source: AC1.1.1, AC1.1.2.
- [x] Step 6: `src/app/workspace/content-view/content-view.component.ts` + `.html` — tabs Previa/Raw (signals, default Previa), `[innerHTML]` del render sanitizado; `path`/`kind`; `data-testid`. Source: AC2.1.1, AC5.2.1.
- [x] Step 7: `src/app/workspace/workspace-view/workspace-view.component.ts` + `.html` — recibe `intent`, `stage`, `path` (route/inputs); `ViewerDataService.getDocument(path)`; estados `empty/loading/preview/raw/empty-doc/error`; banner de error; toolbar Buscar no-op; toggles IA/Historial. Source: US1.1, US2.1, NFR6.1.
- [x] Step 8: `src/app/app.routes.ts` — ruta `workspace` (lazy) al `WorkspaceViewComponent`. Source: US1.1.
- [x] Step 9: pruebas unitarias:
  - `workspace.models.spec.ts` (slug/dedupe).
  - `document-view.models.spec.ts` (+4: id de encabezado, XSS escapado, sin encabezados).
  - `markdown-render.service.spec.ts` (render + caché).
  - `artifact-analyzer.service.spec.ts` (H1–H6, estado vacío, fence ignorado).
  - `outline-panel.component.spec.ts` (lista, vacío, salto).
  - `content-view.component.spec.ts` (Previa por defecto, Raw, sanitización).
  - `workspace-view.component.spec.ts` (carga, error 400, empty-doc, mock `ViewerDataService`).
- [x] Step 10: build check `npm run build:app` (no commit).

## Assumptions

- (Ningún elemento de modelo de datos no pedido aguas arriba.)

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

