# Plan de generación de código — acceso al workspace interactivo

## Summary

- Builds: navegación visible al workspace y apertura de artefactos Markdown desde Intents/Pipeline en esa vista.
- Touches: `src/app/app-shell/app-shell.component.ts`, `src/app/pipeline/pipeline-view/pipeline-view.component.ts`, `src/app/workspace/workspace-view/workspace-view.component.ts`, sus specs, una feature BDD, el formato Prettier de `content-view.component.ts` y `outline-panel.component.ts`, y la migración a Tailwind del CSS de 14 componentes Angular (paso 8) con una feature BDD nueva, el rediseño de los controles del workspace con los tokens del tema (paso 9) y el editor dentro de la columna del contenido con estilos del tema (paso 10).
- Tests: 2 escenarios BDD (navegación al workspace y ausencia de CSS propio en componentes), pruebas Angular dirigidas de navegación, path, retorno, estado vacío y lector no-Markdown, y los specs existentes de los 12 componentes migrados en verde.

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

7. **Reparación de formato (loop-back 1 de Build and Test)** [ ]
   - Origen: Build and Test encontró `npm run format:check:all` con código 1; con `--end-of-line auto` solo 2 archivos tienen formato Prettier real pendiente. La persona eligió «Retry with fix».
   - Ejecutar `npx prettier --write src/app/workspace/content-view/content-view.component.ts src/app/workspace/outline-panel/outline-panel.component.ts`. Solo cambia espacios y saltos de línea: sin cambios de lógica, de configuración de Prettier ni de umbrales.
   - Verificar con `npx prettier --check --end-of-line auto "src/app/**/*.ts" "server/**/*.{js,ts}" "features/steps/**/*.ts" eslint.config.js karma.conf.cjs "scripts/**/*.mjs" package.json angular.json .github/workflows/ci.yml` (sin avisos), `npm run lint` y el comando Angular dirigido.
   - Actualizar `code-summary.md` con el resultado.

8. **Migración del CSS de componentes a Tailwind** [x]
   - Origen: la persona rechazó Code Generation pidiendo cambiar a Tailwind el CSS puro de los componentes («en outline-panel.component.ts se esta usando css puro porque no se esta usando tailwind» / «cambialos»), para todos los componentes con bloque `styles`.
   - Componentes: `app-shell/app-shell.component.ts`, `approvals/approvals-view/approvals-view.component.ts`, `document/document-viewer/document-viewer.component.ts`, `intents/intent-list/intent-list.component.ts`, `pipeline/pipeline-timeline/pipeline-timeline.component.ts`, `pipeline/pipeline-view/pipeline-view.component.ts`, `workspace/block-actions/block-actions.component.ts`, `workspace/content-view/content-view.component.ts`, `workspace/editor-panel/editor-panel.component.ts`, `workspace/outline-panel/outline-panel.component.ts`, `workspace/tools-panel/tools-panel.component.ts` y `workspace/workspace-view/workspace-view.component.ts` (todos bajo `src/app/`).
   - Ampliación pedida por la persona («migra a tailwind»): también `ai/ai-view/ai-view.component.ts` y `terminal/terminal-view/terminal-view.component.ts`, que cargan CSS con `styleUrl`. Pasar sus reglas a utilidades de Tailwind en la plantilla (incluidas `:fullscreen` → variante `[&:fullscreen]:…`/`fullscreen:` arbitraria, pseudoelementos `::before` → `before:…`, y `clamp()` como valor arbitrario), quitar `styleUrl` y eliminar los `.css` que dejan de usarse, junto con `app-shell/app-shell-assistant.css`, que ya no referencia ningún componente.
   - BDD primero: crear `features/tailwind-component-styles.feature` (`# language: es`) y `features/steps/tailwind-component-styles.steps.ts` con un escenario que recorre `src/app/**/*.component.ts` y exige que ningún componente declare `styles` ni `styleUrl(s)`. Ejecutarlo y registrar el fallo (Red) antes de migrar.
   - Migrar cada componente: sustituir sus reglas por clases utilitarias de Tailwind v4 en la plantilla, usando los tokens de `web/tailwind.css` (`bg-panel`, `border-border`, `text-ink`, `text-dim`, `bg-brand-soft`, etc.). Las media queries pasan a variantes responsive (`max-[56rem]:…`, `max-[800px]:…`, `max-[52rem]:…`); los estados a variantes (`hover:`, `focus-visible:`, `focus-within:`, `disabled:`, `placeholder:`); los selectores de `:host` a la propiedad `host: { class: '…' }`; los selectores de elementos (`dl`, `dt`, `textarea`, `button`) a clases en esos elementos; los colores sin token y `color-mix(...)` a valores arbitrarios (`bg-[#f4f7ff]`, `bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]`) para no cambiar el aspecto ni el contraste. Eliminar la propiedad `styles` al terminar.
   - Conservar los nombres de clase que usan los specs, la lógica de plantilla (`[class.x]`) o el propio componente como ganchos (por ejemplo `workspace-return`, `outline`, `pipeline-layout`, `document-fullscreen`, `phase-active`), añadiendo a su lado las utilidades equivalentes. No cambiar lógica, entradas, salidas, textos, `data-testid` ni atributos ARIA.
   - Verificar: el escenario BDD nuevo en verde, los specs de los 12 componentes (comando en `unit-test-instructions.md`), la suite Angular completa (`npx ng test --watch=false`), `npm run build:css`, `npm run build:app`, `npm run lint` y Prettier con `--end-of-line auto`.
   - Actualizar `code-summary.md` con los componentes migrados, las equivalencias no triviales y los resultados.

9. **Controles del workspace con el sistema visual de la app** [x]
   - Origen: la persona rechazó Code Generation porque en `/app/workspace` sigue viendo «botones selectores sin estilo tailwind» (capturas del panel de herramientas y de «Acciones de este bloque») y pidió «mejora ui ux». La migración del paso 8 copió los colores fijos anteriores (`#f4f7ff`, `#65778d`, bordes rectos), que no siguen el estilo del resto de la app.
   - Primero (TDD): añadir a `tools-panel.component.spec.ts` y `block-actions.component.spec.ts`/`content-view.component.spec.ts` pruebas que fallen antes del cambio: los botones y selects del panel usan los tokens del tema (`rounded-lg`, `border-border`, `bg-panel`, `text-ink`) y ya no llevan colores fijos (`#f4f7ff`, `#65778d`); el disparador «Acciones de este bloque» queda oculto hasta hover o foco del bloque (`opacity-0` con `group-hover`/`group-focus-within`) sin perder accesibilidad por teclado.
   - Rediseñar con utilidades de Tailwind y los tokens de `web/tailwind.css`, siguiendo el patrón de `.btn` (`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-panel text-ink text-[13px] hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-brand`):
     - `workspace/tools-panel/tools-panel.component.ts`: secciones con título `text-[11px] font-semibold uppercase tracking-widest text-dim`, `dl` de contexto en rejilla compacta, selects `w-full rounded-lg border border-border bg-panel-2 px-2.5 py-1.5 text-[13px]`, botones secundarios con el patrón `.btn` y ancho completo, «Comparar selecciones» como acción primaria (`bg-brand text-white`) y estado deshabilitado `opacity-50 cursor-not-allowed`; fondo del panel `bg-panel` con `border-l border-border`.
     - `workspace/block-actions/block-actions.component.ts` y el disparador `block-trigger` de `workspace/content-view/content-view.component.ts`: botón compacto con icono y texto pequeño (`text-[11px] text-dim rounded-md border border-border bg-panel hover:text-brand hover:border-brand`), alineado a la derecha del bloque y visible solo con `group-hover`/`group-focus-within` del bloque (y siempre visible cuando el bloque está seleccionado o tiene el menú abierto).
     - `workspace/editor-panel/editor-panel.component.ts` (botones de plantilla) y la barra de `workspace/workspace-view/workspace-view.component.ts` (buscador y botones): mismo patrón `.btn`/inputs del tema; «Editar» como acción primaria.
   - Mantener textos, `data-testid`, ARIA, lógica y ganchos de clase; el contraste del texto sobre los tokens del tema cumple 4.5:1 (ink/dim sobre panel).
   - Verificar con el comando de los 14 componentes, `npx cucumber-js features/tailwind-component-styles.feature`, `npx ng test --watch=false`, `npm run build:css`, `npm run build:app`, `npm run lint` y Prettier con `--end-of-line auto`. Actualizar `code-summary.md`.

10. **Editor dentro del workspace y con estilos del tema** [x]
   - Origen: la persona rechazó Code Generation: «aun hay un error al editar los documentos estan en pie de pagina y no tienen estilos». Al pulsar «Editar», `WorkspaceViewComponent` monta `<aidlc-editor-panel>` fuera de la rejilla `layout`, después del documento, y el editor no tiene estilos de título, etiqueta, `textarea` ni previa.
   - Primero (TDD): añadir a `workspace-view.component.spec.ts` una prueba que falle antes del cambio: con el editor abierto, `editor-panel` está dentro de la rejilla `layout`, en la columna del contenido, y `content-view` no se muestra a la vez; al cerrar el editor vuelve `content-view`. Añadir a `editor-panel.component.spec.ts` pruebas de que el `textarea` usa clases del tema (`rounded-lg`, `border-border`, `bg-panel-2`, fuente monoespaciada), que la previa lleva la clase `md` y que no quedan colores fijos (`#2563eb`).
   - En `workspace/workspace-view/workspace-view.component.ts`: mientras `editorOpen && kind === 'markdown' && editable`, renderizar `<aidlc-editor-panel>` en el lugar de `<aidlc-content-view>` dentro de la rejilla (misma columna central), sin cambiar entradas, salidas ni la lógica de apertura/cierre.
   - En `workspace/editor-panel/editor-panel.component.ts`: tarjeta `rounded-xl border border-border bg-panel shadow-sm`; cabecera fija arriba (`sticky top-14`) con el título `text-[15px] font-semibold` y las acciones Guardar (primaria), Copiar, Recargar, Comprobar permisos y Cerrar alineadas a la derecha; estado y error como texto pequeño (`text-dim`/`text-red`); plantillas como chips; dos columnas (`grid-cols-2`, `max-[56rem]:grid-cols-1`) con etiquetas «Fuente» y «Previa» en estilo de sección pequeña; `textarea` `w-full min-h-[60vh] resize-y rounded-lg border border-border bg-panel-2 p-3 font-mono text-[13px] leading-relaxed text-ink focus-visible:outline-brand`; previa con clase `md` en un contenedor `rounded-lg border border-border bg-panel p-4 overflow-auto max-h-[60vh]`. Sustituir `#2563eb` por el token `brand`.
   - Mantener textos, `data-testid`, ARIA, atajo Escape y lógica de guardado.
   - Verificar con el comando de los 14 componentes, `npx cucumber-js features/tailwind-component-styles.feature`, `npx ng test --watch=false`, `npm run build:css`, `npm run build:app`, `npm run lint` y Prettier con `--end-of-line auto`. Actualizar `code-summary.md`.

11. **Índice del workspace: colisión de clases y jerarquía visual** [x]
   - Origen: la persona rechazó Code Generation con «falta» y una captura del índice: contorno negro alrededor del panel y entradas sin jerarquía.
   - Causa: el `<nav>` de `workspace/outline-panel/outline-panel.component.ts` conserva la clase gancho `outline`, que en Tailwind v4 es la utilidad `outline-style: solid` y dibuja el contorno negro.
   - Primero (TDD): en `outline-panel.component.spec.ts`, pruebas que fallen antes del cambio: el `<nav>` no lleva la clase `outline`; existe un encabezado visible «Índice»; las entradas de nivel 1 tienen peso mayor (`font-semibold`) que las de niveles inferiores (`text-dim`) y la sangría se aplica por nivel; la entrada activa lleva `aria-current="true"` y clases `bg-brand-soft text-brand`.
   - Renombrar la clase gancho a `outline-panel` y actualizar cualquier spec o selector que la use (incluidas las variantes `max-[56rem]:` del paso 8). Auditar el resto de clases gancho conservadas en los 14 componentes migrados contra los nombres de utilidades de Tailwind v4 (`outline`, `container`, `border`, `shadow`, `ring`, `table`, `contents`, `hidden`, `block`, `grid`, `flex`, `static`, `fixed`, `sticky`, `truncate`, `invisible`, `collapse`, `group`, `peer`, `prose`, `transform`, `filter`…) y renombrar con prefijo las que choquen sin intención, actualizando sus specs.
   - Jerarquía visual del índice con tokens del tema: encabezado «Índice» en estilo de sección pequeña (`text-[11px] font-semibold uppercase tracking-widest text-dim`); H1 `font-semibold text-ink`, H2 `text-ink`, H3–H6 `text-dim text-[12.5px]`, con sangría por nivel; hover `bg-panel-2`; entrada activa (la última a la que se saltó, emitida por `jumpTo`, o la recibida como `@Input() activeSectionId`) `bg-brand-soft text-brand` con `aria-current="true"`; los filtros rápidos con el mismo estilo de chip con contador para «Tareas pendientes» e «Invariantes». Si hace falta, añadir el `@Input() activeSectionId` en `OutlinePanelComponent` y pasarlo desde `WorkspaceViewComponent` al saltar; sin cambiar la lógica de salto.
   - Verificar con el comando de los 14 componentes, `npx cucumber-js features/tailwind-component-styles.feature`, `npx ng test --watch=false`, `npm run build:css`, `npm run build:app`, `npm run lint` y Prettier con `--end-of-line auto`. Comprobar en `public/tailwind.css` que no se genera `.outline{` por el gancho. Actualizar `code-summary.md`.

## Límites de cambios

- Limitar el cambio a `AppShellComponent`, el flujo de apertura de artefactos del `PipelineViewComponent`, el estado vacío/retorno de `WorkspaceViewComponent` y sus pruebas/BDD, el formateo Prettier (sin cambios de lógica) de `content-view.component.ts` y `outline-panel.component.ts` del paso 7, y la sustitución de los bloques `styles` por clases Tailwind en los 12 componentes del paso 8 (solo estilos: sin cambios de lógica ni de comportamiento).
- No modificar `web/tailwind.css` ni los estilos globales salvo que una utilidad no pueda expresarse en la plantilla; si ocurre, anotarlo en `code-summary.md`.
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
