# Code Generation Plan — u2-header-context

## Summary

- Builds: header enriquecido de la terminal del agente (chip CPU/RAM, contexto AI-DLC, chips de Gate y `[Revisar artefacto]`), barra de comandos rápidos y aviso accesible de espera sobre la base de U1, con apertura del artefacto en el visor y retorno a `/app/terminal`
- Touches: `src/app/terminal/terminal-view/*` (componentes nuevos y extensiones de `agent-terminal-header`, `terminal-window`, `terminal-feedback`, `terminal-api.models`), `src/app/workspace/workspace-view/workspace-view.component.ts` (+ specs), `features/terminal-header-context.feature`, `features/steps/terminal-header-context.steps.ts`
- Tests: escenarios BDD de estados/selección/avisos/comandos rápidos, 5–8 pruebas unitarias Jasmine por componente nuevo y ampliación de las specs de cabecera/ventana/feedback/visor (modelos puros sin Angular)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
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
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona confirmó en la entrevista mantener la postura mixta ya afirmada por el equipo —escenarios BDD antes de implementar y prueba unitaria TDD por unidad (Q3 = A)—; por eso la metodología sigue siendo `custom` y no una cadencia única.\n- **Cobertura**: piso de 80 % de líneas, obligatorio antes de integrar un cambio a `main` (Q3 = A); debe verificarse tanto en la app Angular como en el servidor.\n- **CI**: el pipeline ejecuta como gates obligatorios `npm run lint`, `npm run format:check:all`, BDD (`npx cucumber-js`), unitarias Angular, cobertura Angular con umbral del 80 % de líneas (`ng test --code-coverage` + `npm run verify:coverage` + `karma.conf.cjs`), cobertura del servidor con umbral del 80 % (`npm run test:server:coverage`, `--test-coverage-lines=80`) y los builds de Angular y CSS. La rama de trabajo actual (`feat/visor-aprobaciones-y-actividad`) ya contiene ese workflow; `main` conserva la versión anterior (sin lint, formato ni cobertura del servidor) hasta que se integre el PR, momento en que el gate queda efectivo en `main`.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.\n- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato; Playwright (`@playwright/test`) para la base E2E.\n- **Cuatro niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`), unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas y Playwright E2E base como cuarto nivel permanente de pruebas del equipo (Q3 = A). `@playwright/test` aún no está en `package.json`; se añadirá como `devDependency` en este intent para cubrir los flujos críticos de extremo a extremo (por ejemplo, launcher permitido → sesión PTY → terminal muestra la sesión). El workflow actual no ejecuta Playwright.\n- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador."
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
      "Custom ordering - Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:2ef96da046f025cd770b77be83af390d0a4de5c41f9eff8a3b663814e6065e2c",
  "contract_sha256": "sha256:ccb41dc45826fbb441f3b9590229b33a1023ebd15f766cbe4cc0a4f4e916271f"
}
```

## Alcance y contexto

Unidad: `u2-header-context` (kind `ui`, complejidad M) — superficie de UI del header enriquecido, la barra de comandos rápidos y el aviso accesible sobre la base Angular de U1. Historias: US3.1, US3.2, US3.3, US4.1, US4.2 y el contenido del header de US7.1 (los controles de ventana, `[...]`, menús, PiP y cierre son de U3). Proyecto brownfield: se modifica en su sitio sin duplicar archivos y sin tocar servidor/backend ni `/api/file`; no se añaden dependencias runtime ni configuración de build/CI nueva.

Fuentes de diseño: `functional-design/functional-spec.md`, `functional-design/frontend-components.md`, `functional-design/functional-design-questions.md` (Q1 = A), `nfr-requirements/` (Q1–Q3 = A), `nfr-design/` (Q1–Q2 = A), `infrastructure-design/`, `contract-summary.md` (C1–C4, C6), `requirements.md`, `unit-of-work.md`.

**Contrato de pruebas (Testing Contract, resuelto por la herramienta — autoritativo para la Parte 2):** metodología `custom`; orden: «Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD)». Estrategia Standard: 5–8 pruebas por componente + integración en fronteras clave. Piso del 80 % de líneas en Angular y servidor (lo verifica Build and Test sobre la suite completa). Idioma: español en textos visibles, mensajes de error y comentarios; identificadores y claves en inglés/semi-inglés.

**Decisiones de diseño vinculantes para la implementación:**
- Nombre accesible del chip de Gate = texto visible `Gate: {stage}` (sin `aria-label` que lo sustituya; contrato C6); `title="Gate pendiente: {stage}"`.
- `WaitingNoticeBar` con las entradas del contrato C4 (`visible`, `text`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`); `manualMode = (gateState === 'manual')` y `unreadable` se evalúa por separado.
- Señal única de ancho `widthClass` (`compact` 640–1023 px / `wide` ≥1024 px) con un `ResizeObserver` sobre la ventana en `TerminalWindowComponent`; alimenta estilos y decisiones de plantilla/foco (`tabindex`/`aria-describedby` del chip y destino del foco tras `state-load`).
- `[Revisar artefacto]` abre con `SelectedDocumentService.select(path)` + `Router.navigate(['/workspace'], { queryParams: { path, returnTo: '/terminal', intent, phase, stage } })`; `WorkspaceViewComponent.returnToList()` amplía su allowlist con `/terminal`.
- `state-load`/`metrics-load` como tipos aditivos de `TerminalErrorType` con `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status }`; `TerminalFeedbackComponent.actionLabel()` devuelve `Reintentar` para ellos; `retryStateLoad()` repite `GET /api/agent` (nunca `start`).
- Sin persistencia ni telemetría propias de U2: solo `TerminalPreferencesStore` (U1) para el historial de comandos enviados; sin dependencias nuevas (tampoco de accesibilidad automática).

## Trazabilidad historia → paso del plan

| Historia / AC | Pasos del plan |
|---|---|
| US3.1 (AC3.1.2, AC3.1.3) — chip CPU/RAM y degradación | 4, 6, 7, 12 |
| US3.2 (AC3.2.1–AC3.2.5) — contexto AI-DLC y chips de Gate | 3, 4, 6, 8, 11, 12 |
| US3.3 (AC3.3.1–AC3.3.3) — `[Revisar artefacto]` y apertura del artefacto | 3, 4, 8, 12, 13 |
| US4.1 (AC4.1.1–AC4.1.4) — aviso accesible de espera/modo manual/error | 3, 4, 9, 12 |
| US4.2 (AC4.2.1–AC4.2.3) — barra de comandos rápidos y `Request Changes` | 3, 4, 10, 12 |
| US7.1 (parte U2: contenido del header, foco/ARIA/contraste de sus controles) | 4, 6, 8, 11, 12 |
| NFR1 (pruebas/cobertura/lint), NFR3/NFR4 (accesibilidad/estados), NFR5/NFR6 (sin red nueva, responsive, compatibilidad C4/C6) | 2, 3, 4, 5–14, 15 |

## Pasos de implementación

- [x] **Step 1 — Estructura y configuración del proyecto.** Verificar la estructura existente (`src/app/terminal/terminal-view/`, `src/app/workspace/workspace-view/`, `features/`, `features/steps/`, `karma.conf.cjs`, `cucumber.js`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`). Confirmar que no hacen falta dependencias runtime ni archivos de configuración nuevos (Angular 20 standalone + signals, Tailwind 4, Font Awesome local, RxJS, Karma/Jasmine, Cucumber ya cubren U2) y que `.github/workflows/ci.yml` no cambia. No se modifican archivos previos al trabajo (p. ej. `.gitattributes`, `.gitignore`, `AGENTS.md`); los archivos existentes del visor que U2 extiende se tocan solo donde el diseño lo indica.

- [x] **Step 2 — Verificar el runner de pruebas y registrar el comando unitario exacto.** Confirmar que `npx ng test --watch=false` y `npx cucumber-js` funcionan con la configuración existente y dejar en `unit-test-instructions.md` el comando exacto de la unidad (ver `unit-test-instructions.md` ya escrito en la Parte 1): BDD de la unidad (`npx cucumber-js features/terminal-header-context.feature`) y Angular de la unidad con `--include` por archivo. Sin cambios en `karma.conf.cjs`, `cucumber.js` ni umbrales.

- [x] **Step 3 — Escenarios BDD primero (Red).** Crear `features/terminal-header-context.feature` + `features/steps/terminal-header-context.steps.ts` (Gherkin en español, pasos que importan los modelos puros `terminal-header.models.ts` y el catálogo `quick-commands.ts`, sin Angular ni navegador). Escenarios mínimos: (1) sin sesión activa el header muestra `Gate: sin gates`, no hay aviso y controles deshabilitados; (2) con sesión y `gateState=ok` sin Gates: `Gate: sin gates`, sin aviso, respuestas deshabilitadas; (3) con sesión y Gates: contexto `Contexto AI-DLC: intent …` + `Fase/Etapa`, un chip por Gate, selección por defecto del primero de izquierda a derecha; (4) selección explícita de un segundo chip y persistencia al cambiar de Gate/se pierde si desaparece; (5) `gateState=manual` → `Gate no detectado`, aviso `Modo manual: responde con los comandos rápidos`, respuestas habilitadas; (6) `gateState=unreadable` → `Gate: error`, aviso `No se pudo leer el estado de Gates (aidlc-state.md).`, `[Revisar artefacto]` deshabilitado con tooltip de error; (7) `[Revisar artefacto]`: habilitado solo con `sessionActive`, `gateState=ok`, `artifactPath` no vacío y `artifactExists=true`; deshabilitado con cada tooltip; abrir el segundo Gate usa su `artifactPath` y navega a `/workspace` con `returnTo=/terminal`; ruta inválida → `Solo se pueden abrir rutas del proyecto.`; (8) aviso: textos exactos 1 Gate / 2+ Gates / manual / error; (9) comandos rápidos: habilitación por sesión/Gate/modo manual, `Request Changes` inserta el prefijo sin enviar y `Approve`/`Looks correct`/`Continue` envían; (10) `widthClass`: 640/1023 → `compact`, 1024 → `wide`. Ejecutar `npx cucumber-js features/terminal-header-context.feature`, registrar la salida fallida (Red) antes de crear los modelos.

- [x] **Step 4 — Pruebas unitarias primero por unidad/componente (Red).** Escribir antes del código las specs Jasmine/Karma:
  - `terminal-header.models.spec.ts` (modelo puro, sin Angular): ≥8 casos sobre copy/estados, selección efectiva de Gate, habilitación/tooltip de `[Revisar artefacto]`, construcción de `noticeText`, reglas de habilitación de `QuickCommandBar`, validación/normalización de ruta y `classifyWidthClass` (640/1023/1024).
  - `system-status-chip.component.spec.ts`: ≥6 casos (loading, OK amplio, compacto enfocable con tooltip vía `aria-describedby`, parcial `n/d`, error total `CPU/RAM: No disponible`, `aria-label` por estado).
  - `gate-chip-group.component.spec.ts`: ≥6 casos (sin sesión → `Gate: sin gates` sin chips; vacío; chips con nombre accesible `Gate: {stage}` y `aria-pressed`; selección por defecto del primero; clic/`Enter`/`Espacio` emiten `select` y `Tab` no cambia selección; `Gate no detectado`; `Gate: error`).
  - `review-artifact-button.component.spec.ts`: ≥6 casos (habilitado con Gate con artefacto existente y `aria-label="Revisar artefacto de {stage}"`; deshabilitado con los tres tooltips exactos y `aria-disabled="true"` sin `disabled` nativo, enfocable, ignora clic/`Enter`/`Espacio`; `open` emite `artifactPath`; recalcula al cambiar de Gate).
  - `quick-command-bar.component.spec.ts`: ≥6 casos (orden y etiquetas de los 4 botones, `aria-label`, habilitación/deshabilitado y tooltips sin sesión/sin Gate/modo manual/`unreadable`, `stateError` informativo, `respond` e `insertToXterm`, ausencia del botón `[...]`).
  - `waiting-notice-bar.component.spec.ts`: ≥5 casos (no renderiza con `visible=false`; `role="status"` + `aria-live="polite"`; renderiza `text`; `error`/`mode`/`manualMode`/`gateCount`; sin controles interactivos).
  - Ampliar `agent-terminal-header.component.spec.ts`: ≥6 casos (dos filas, título `h2` único, contexto en estados `loading`/`ok`/`no-intent`/`unreadable`, `loading` muestra `Gate: ...`, salidas `startRequested`/`gateSelected`/`reviewRequested`, `focusStartButton()` y `focusStatusChip()`).
  - Ampliar `terminal-window.component.spec.ts`: ≥10 casos (derivaciones desde `AgentState`; `selectedGateId` efectivo; `openArtifact` → `SelectedDocumentService.select` + `Router.navigate` con `queryParams`; alerta de ruta inválida; `respond` encola `Approve\r`/`Looks correct\r`/`continue\r` y confirma `Respuesta enviada: …` + historial; `Request Changes` inserta prefijo y enfoca xterm, `commandSubmitted` confirma y registra; fallo de envío con alerta exacta y línea de xterm conservada; `state-load` con `type='state-load'` y `Reintentar` que llama `getState()` y nunca `start()`; `metrics-load` degradado; `widthClass` por `ResizeObserver` y limpieza; foco tras reintento éxito en compacto vs amplio; visibilidad del aviso; soporte de `Router`/`SelectedDocumentService` en el TestBed).
  - Ampliar `terminal-feedback.component.spec.ts`: `state-load`/`metrics-load` devuelven `Reintentar` y los tipos base U1 conservan su acción.
  - Ampliar `terminal-api.models.spec.ts` si procede (union `TerminalErrorType`).
  - Ampliar `workspace-view.component.spec.ts`: `returnToList()` con `returnTo='/terminal'` navega a `/terminal`; valor no permitido (`https://evil.example`) cae a `/intents`; permitidos previos intactos.
  - Ajustar únicamente lo necesario en `terminal-view.component.spec.ts` / `agent-terminal.component.spec.ts` si la inyección de `Router`/nuevos componentes lo requiere, manteniéndolos en verde.
  Ejecutar el comando Angular de la unidad y registrar los fallos (Red).

- [x] **Step 5 — Implementar modelos puros y copy constante (Green).** Crear `terminal-header.models.ts` con tipos y funciones puras (`TerminalGateState`, `TerminalContextState`, `TerminalWidthClass`, constantes de copy exacto de U2, `classifyWidthClass`, `effectiveGateId`, `buildGateChipLabel`/`gateTooltip`, `reviewArtifactState`, `normalizeArtifactPath`/`isArtifactPathAllowed`, `buildNoticeText`, `contextLines`, `quickCommandsState`, `isRequestChangesSubmitted`, `stateLoadProblem`). Ampliar `terminal-api.models.ts` con `'state-load' | 'metrics-load'` en `TerminalErrorType` (sin alterar `classifyTerminalError` base). Ejecutar specs de modelos (Green) y BDD de modelos.

- [x] **Step 6 — Implementar `SystemStatusChipComponent` (`system-status-chip.component.ts`).** Standalone, `OnPush`, `input()` `loading`/`metrics`/`widthClass`; estados loading/OK/parcial/error con textos, `aria-label` y tooltips exactos; en `compact` `tabindex="0"` y `aria-describedby` al tooltip visible con foco; en `wide` no interactivo; icono + texto (no solo color); `data-testid` en chip/tooltip. Specs en verde.

- [x] **Step 7 — Implementar `GateChipGroupComponent` (`gate-chip-group.component.ts`).** Standalone `OnPush`; props C4 (`gates`, `sessionActive`, `contextState`, `gateState`, `manualMode`, `selectedGateId`) y `output select`; precedencia de estados (sin sesión/`unreadable`/`manual`/vacío/chips); chip con texto visible `Gate: {stage}` como nombre accesible (sin `aria-label` que lo sustituya) y `title="Gate pendiente: {stage}"`; `aria-pressed="true"` + `fa-check` + borde marcado; `@for track gate.id`. Specs en verde.

- [x] **Step 8 — Implementar `ReviewArtifactButtonComponent` (`review-artifact-button.component.ts`).** Standalone `OnPush`; props C4 (`gate`, `sessionActive`, `contextState`, `gateState`) y `output open: string`; habilitación única; tooltips/nombres accesibles exactos; deshabilitado enfocable con `aria-disabled="true"` sin `disabled` nativo e ignora activaciones; icono + texto; `data-testid`. Specs en verde.

- [x] **Step 9 — Implementar `WaitingNoticeBarComponent` (`waiting-notice-bar.component.ts`).** Standalone `OnPush`; props C4 (`visible`, `text`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`); región `role="status"` + `aria-live="polite"` no interactiva; renderiza `text` cuando `visible` y `text` no vacío; `error`/`mode`/`manualMode` para estado visual no cromático. Specs en verde.

- [x] **Step 10 — Implementar `QuickCommandBarComponent` (`quick-command-bar.component.ts`).** Standalone `OnPush`; props C4 (`sessionActive`, `gatePending`, `gateState`, `manualMode`, `stateError`) + opcionales `commands`/`requestChangesPrefix`; 4 botones fijos con etiquetas/aria-label exactos; habilitación por sesión/Gate/modo manual; deshabilitados enfocables con tooltip; `stateError` informativo (sin deshabilitar; `aria-busy` si procede); outputs `respond` e `insertToXterm`; contenedor final reservado para el `[...]` de U3. Specs en verde.

- [x] **Step 11 — Extender `AgentTerminalHeaderComponent` y `TerminalFeedbackComponent`.** Header en dos filas: fila 1 `[> Iniciar]` + `h2` + `SystemStatusChip`; fila 2 contexto AI-DLC + `GateChipGroup` (o `Gate: ...` en `loading`) + `ReviewArtifactButton`; inputs de C4 y `selectedGateId`/`widthClass`/`contextState`; cálculo del Gate seleccionado efectivo; outputs `startRequested`, `gateSelected`, `reviewRequested`; métodos `focusStartButton()` (mantener) y `focusStatusChip()`. En `TerminalFeedbackComponent.actionLabel()` devolver `Reintentar` también para `state-load`/`metrics-load`. Specs en verde.

- [x] **Step 12 — Extender `TerminalWindowComponent`.** Derivaciones `computed` sobre `AgentState` (`metrics`, `context`, `contextState`, `gates`, `gateState`, `manualMode`, `selectedGateId` efectivo, `selectedGate`, `gatePending`, `stateError`, `noticeText`/`noticeMode`/`noticeError`/`noticeGateCount`, `waitingVisible`); `ResizeObserver` sobre la ventana → signal `widthClass` con limpieza en `ngOnDestroy`; `selectGate(id)`; `openArtifact(path)` con validación de ruta, `SelectedDocumentService.select` y `Router.navigate` + alertas de error; `sendResponse(label)` por el pipeline FIFO de entrada de U1 con éxito→historial+toast y error→alerta sin borrar xterm; `insertRequestChanges(prefix)` → `xtermArea().insertCommand` + foco; `recordCommand(line)` ampliado para `Request Changes: …`; `retryStateLoad()` y construcción de `TerminalProblem` `state-load`/`metrics-load`; foco tras cierre de alerta (`compact` → chip, `wide` → `[> Iniciar]`); render/wiring de `QuickCommandBar`, `WaitingNoticeBar` (con `sr-only` si minimizado) y `AgentTerminalHeader`; `[Revisar artefacto]` con `reviewRequested`; sin peticiones, temporizadores ni `EventSource` nuevos. Specs en verde.

- [x] **Step 13 — Extender `WorkspaceViewComponent.returnToList()` y ajustar specs existentes.** Ampliar la allowlist de `returnTo` con `/terminal` (`/pipeline`, `/codekb`, `/terminal`, `/intents`; cualquier otro valor → `/intents`); actualizar su spec con casos `/terminal` y valor no permitido; mantener en verde el resto de specs existentes que montan `TerminalWindow` (añadir `provideRouter([])`/dobles si hace falta, sin alterar el comportamiento base de U1).

- [x] **Step 14 — Verificación local de la unidad (build, lint, formato, BDD y unitarias).** Ejecutar en orden: `npx cucumber-js features/terminal-header-context.feature` (verde), el comando Angular unitario de la unidad (verde), `npm run lint`, `npx prettier --write` solo sobre los archivos nuevos/modificados de U2 (y `npm run format:check:all` si el árbol queda formateado), `npm run build:app` (verde con `strictTemplates`). No se modifican umbrales ni el workflow de CI. Registrar resultados (sin afirmar ejecución de la suite completa; Build and Test la ejecutará).

- [x] **Step 15 — Documentación, manifiesto y trazabilidad.** Crear `code-summary.md` (archivos creados/modificados, decisiones clave, cobertura/pruebas ejecutadas y pruebas escritas no ejecutadas con su motivo, desviaciones), `source-manifest.json` con **todas** las rutas de código fuente creadas/modificadas por U2 (componentes nuevos, `terminal-header.models.ts`, extensiones de `agent-terminal-header`/`terminal-window`/`terminal-feedback`/`terminal-api.models`, `workspace-view.component.ts`, sus `*.spec.ts` y `features/terminal-header-context.feature` + `features/steps/terminal-header-context.steps.ts`), y `traceability.json` con `aidlc engine sensor-traceability --stage code-generation --output-path <ruta> --write-upstream` y las filas `status`/`target` actualizadas a archivos existentes (OK/Deferred/N/A según corresponda). Marcar todas las casillas del plan al completar cada paso.
