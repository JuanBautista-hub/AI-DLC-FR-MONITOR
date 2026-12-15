# Plan de generación de código — acceso al workspace interactivo

## Summary

- Builds: navegación visible al workspace y apertura de artefactos Markdown desde Intents/Pipeline en esa vista.
- Touches: `src/app/app-shell/app-shell.component.ts`, `src/app/pipeline/pipeline-view/pipeline-view.component.ts`, `src/app/workspace/workspace-view/workspace-view.component.ts`, sus specs y una feature BDD.
- Tests: 1 escenario BDD y pruebas Angular dirigidas de navegación, path, retorno, estado vacío y lector no-Markdown.

## Alcance y dependencias

Implementar la opción elegida por la persona: añadir un acceso visible a Workspace y abrir allí los artefactos Markdown seleccionados en las listas de Intents/Pipeline. El workspace ocupa el área de contenido bajo la navegación de la aplicación; no se invoca automáticamente la pantalla completa del navegador. La selección se transporta con Angular Router y se carga mediante `ViewerDataService` y los inputs existentes de `WorkspaceViewComponent`.

El workspace conserva el contexto de retorno al listado desde el que se abrió. Si se accede a `/workspace` sin path, muestra un estado vacío explicativo con una forma de volver a Intents. Los formatos no Markdown continúan en el lector actual. La raíz `/` conserva su redirección a `/intents`.

No se cambian endpoints, contratos, servicios de persistencia ni el análisis/renderizado de Markdown. No se añaden dependencias.

## Implementación y pruebas

1. **Runner y línea base** [x]
   - Karma/Jasmine y Cucumber existentes; no se instalan paquetes.
   - Línea base sin modificar fuentes: comando Angular dirigido — 34/34 pruebas correctas.
   - Comando Angular dirigido: `npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts`.
   - Comando BDD dirigido: `npx cucumber-js features/workspace-navigation.feature`.

2. **BDD primero**
   - Crear `features/workspace-navigation.feature` y `features/steps/workspace-navigation.steps.ts` antes de tocar código de producción.
   - Un escenario recorre el acceso Workspace, apertura de Markdown con contexto, retorno al origen y conservación del lector para formatos no Markdown.
   - Los pasos ejecutan el comando Angular dirigido y verifican su resultado; ejecutar BDD después de escribir las regresiones Angular y antes de implementar.

3. **Regresión de navegación principal**
   - Añadir primero a `app-shell.component.spec.ts` la comprobación del enlace Workspace y de su ruta navegable; ampliar el fixture del router para registrar `/workspace`.
   - Añadir el tab Workspace al shell sin cambiar la ruta raíz ni las pestañas actuales.

4. **Regresión de apertura de Markdown**
   - Añadir primero a `pipeline-view.component.spec.ts` una prueba de que un `StageArtifact` Markdown navega a `/workspace` con `path`, `intent`, `phase`, `stage`, `unit` cuando esté presente y un destino de retorno interno.
   - Añadir una prueba de regresión que compruebe que un artifact no Markdown sigue montando `DocumentViewerComponent` y permite «Volver a artefactos».
   - Implementar la bifurcación en `PipelineViewComponent.openDocument()`: usar Router para Markdown; mantener el flujo inline para los demás formatos. `IntentsViewComponent` ya aloja el mismo `PipelineViewComponent`, así que ambos orígenes quedan cubiertos.

5. **Regresión del estado de Workspace**
   - Añadir primero a `workspace-view.component.spec.ts` pruebas para carga a partir de `path`, retorno al origen guardado, fallback seguro a Intents si el origen no es admitido y estado vacío útil sin path.
   - Implementar el control «Volver a artefactos» y el estado vacío con navegación a Intents. Enlazar query params a los `@Input()` existentes mediante el `withComponentInputBinding()` ya configurado; no añadir otro cargador ni otra API.
   - Conservar el foco visible y nombres accesibles de los controles nuevos; verificar que no se llama a `requestFullscreen()` automáticamente.

6. **Integración, calidad y trazabilidad**
   - Ejecutar `npx ng test --watch=false --include=src/app/app-shell/app-shell.component.spec.ts --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts` y `npx cucumber-js features/workspace-navigation.feature`.
   - Ejecutar `npm run build:app`, `npm run lint` y `npm run format:check:all`.
   - Crear `code-summary.md` y `traceability.json` para FR1–FR4, AC1.1–AC4.2 y NFR1–NFR3. Como no hay Units en este bugfix, no crear `source-manifest.json`.

## Límites de cambios

- Limitar el cambio a `AppShellComponent`, el flujo de apertura de artefactos del `PipelineViewComponent`, el estado vacío/retorno de `WorkspaceViewComponent` y sus pruebas/BDD.
- No hacer que `/` deje de abrir Intents.
- No eliminar el lector actual ni cambiar el comportamiento de JSON, imágenes, HTML u otros formatos no Markdown.
- No introducir APIs, persistencia, dependencias o despliegue remoto.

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
  "input_sha256": "sha256:ff48bb3b9d6bbf47da83115cf4658634af58500ad3bee39885214c629d630a9b",
  "contract_sha256": "sha256:c6a69b546356a09b08ccf269f30d453599804549e7f91fd54ab896946756c612"
}
```
