# Plan de generación de código — u3-edit-drafts

## Summary

- Builds: panel de edición dual, borrador por ruta en memoria y acceso Editar en el workspace.
- Touches: `src/app/workspace/`, `src/app/document/document-viewer/`, `src/app/intents/services/viewer-data.service.ts` y pruebas BDD/Jasmine.
- Tests: 6 escenarios Gherkin y 5–8 unitarias por cada servicio/componente nuevo o modificado; 80 % de cobertura global comprobada en Build and Test.

## Steps

- [x] **Step 1 — Verificar el runner existente y la ejecución acotada.** Confirmar Karma/Jasmine y la orden de pruebas de U3 antes del primer test-first cycle. Sin cambios de configuración ni dependencias.
- [x] **Step 2 — Escribir BDD antes de la implementación.** Añadir `features/workspace-edit-drafts.feature` y sus pasos TypeScript para AC2.3.1–AC2.3.2, AC2.4.1–AC2.4.3 y AC5.1.2: entrada Editar, política `editable`, borrador por ruta, 200, 403 y 409. Ejecutar el archivo Gherkin y registrar el rojo esperado.
- [x] **Step 3 — TDD para el dueño del borrador.** Añadir `src/app/workspace/services/artifact-draft.service.spec.ts` con 5–8 pruebas de inicialización/lectura, aislamiento por ruta, actualización de contenido, retención de `baseMtime`, error, limpieza explícita y nueva instancia vacía. Ejecutar la orden acotada; luego añadir el tipo `Draft` a `workspace.models.ts`, implementar `ArtifactDraftService` como único Map en memoria y retirar el Map/helpers de `ViewerDataService`; actualizar sus pruebas.
- [x] **Step 4 — TDD para `EditorPanelComponent`.** Escribir primero 5–8 pruebas para preview seguro, cambios dirty, guardado explícito, éxito 200, 403 con retención y refresco explícito de permisos, 409 sin rebase/reintento, copia/recarga confirmada y estado accesible. Después implementar `src/app/workspace/editor-panel/editor-panel.component.ts` con controles con `data-testid`, foco/teclado y estados indicados.
- [x] **Step 5 — TDD de integración del workspace y consumidor existente.** Añadir casos a `workspace-view.component.spec.ts` para mostrar/ocultar Editar, apertura con path/content/mtime, persistencia al cambiar path y retorno de foco. Actualizar primero `document-viewer.component.spec.ts` para verificar el uso del nuevo dueño de borrador y el conflicto sin sobrescritura automática; actualizar primero las pruebas de `viewer-data.service.spec.ts` por la retirada de sus helpers de drafts.
- [x] **Step 6 — Integrar la UI y conservar los consumidores Angular existentes.** En `WorkspaceViewComponent`, conservar `editable`/`mtimeMs`, ofrecer el Editar de documento solo para Markdown editable y conectar `EditorPanelComponent`; pasar la sección/foco opcional para la conexión futura de U5 sin implementar su acción por bloque. Migrar `DocumentViewerComponent` al `ArtifactDraftService` compartido para Pipeline/Aprobaciones y quitar la segunda fuente de drafts de `ViewerDataService`. Mantener C1/C3 y el backend sin cambios.
- [x] **Step 7 — Completar BDD y regresiones.** Conectar los pasos BDD a los adaptadores disponibles, ejecutar los 6 escenarios y el comando Karma acotado; conservar los casos existentes de edición/documentos y corregir las regresiones de la nueva propiedad compartida.
- [x] **Step 8 — Entrega del Unit.** Ejecutar build Angular, lint y formato; escribir `code-summary.md`, `source-manifest.json` y `traceability.json`. El target NFR4.1 (80 % global Angular/servidor) se reporta como comprobación del conjunto completo, no como umbral por Unit.

## Story-to-code traceability

| Step | Story / AC | Resultado |
|---|---|---|
| 2, 4, 5, 6 | US2.3 / AC2.3.1 | Editar de documento abre la edición dual para Markdown editable. |
| 2, 4, 5, 6 | US2.3 / AC2.3.2 | Los documentos no editables permanecen en lectura y conservan consultas. |
| 2, 3, 4, 5, 6 | US2.4 / AC2.4.1 | 409 conserva draft y `baseMtime`; ofrece recuperación explícita sin force-save. |
| 2, 3, 5, 6 | US2.4 / AC2.4.2 | Draft por path vive en memoria durante la sesión y no se restaura tras F5. |
| 2, 3, 4, 5, 6 | US2.4 / AC2.4.3 | Guardado explícito C1 200 actualiza `mtime` y limpia el draft guardado. |
| Traceability | US5.1 / AC5.1.1 | El historial/metadatos pertenece a `u4-history-diff`; U3 no crea ni modifica ese endpoint. |
| 2, 4, 6 | US5.1 / AC5.1.2 | Un intento en archivo protegido conserva respuesta 403 y contenido en disco intacto. |

## Constraints

- No se agregan paquetes, endpoints ni cambios al servidor o al motor `aidlc`.
- El tipo `Draft` y `ArtifactDraftService` materializan entidades ya definidas en C5/`entities.md`; no se añade persistencia ni un modelo de negocio nuevo.
- El editor nuevo reutiliza `MarkdownRenderService`; el preview nunca inserta HTML no sanitizado.
- La escritura continúa a través de `ViewerDataService.saveDocument` y C1; cada error conserva el borrador y no lanza un reintento automático.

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
