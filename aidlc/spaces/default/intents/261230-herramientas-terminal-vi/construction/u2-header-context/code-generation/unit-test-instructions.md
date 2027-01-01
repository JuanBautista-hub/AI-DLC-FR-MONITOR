# Instrucciones de pruebas unitarias — u2-header-context

## Marco de pruebas y configuración

- **Angular (SPA)**: Karma + Jasmine (`@angular/build:karma`, `karma.conf.cjs`, ChromeHeadless) con especificaciones `*.spec.ts` junto al componente/modelo. Los modelos puros (`terminal-header.models.ts`) y el catálogo `quick-commands.ts` se prueban sin Angular ni DOM.
- **BDD**: Cucumber + Gherkin en español (`@cucumber/cucumber`, `tsx/cjs`), `features/terminal-header-context.feature` y `features/steps/terminal-header-context.steps.ts`. Los escenarios validan los modelos puros de U2 (estados/copy, selección de Gate, habilitación de `Revisar artefacto`, aviso, comandos rápidos y `widthClass`) sin navegador.
- **Configuración existente que se reutiliza (sin cambios)**: `package.json`, `karma.conf.cjs`, `cucumber.js`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc.json`. No se añaden dependencias (tampoco de desarrollo) ni archivos de configuración nuevos para U2; no se cambian umbrales ni el workflow `.github/workflows/ci.yml`.
- **Sin servidor/backend en U2**: no hay pruebas de servidor nuevas (U2 no modifica `server/`); la suite de servidor existente debe permanecer verde.

## Cómo ejecutar las pruebas de ESTA unidad

Todos los comandos se ejecutan tal cual desde la raíz del workspace (sin `cd` ni cambios de carpeta). Orden recomendado: BDD (escenarios primero), luego unitarias Angular de la unidad.

1. **Escenarios BDD de la unidad** (ejecutable antes del primer ciclo test-first; al inicio fallan porque los modelos aún no existen — Red):

```bash
npx cucumber-js features/terminal-header-context.feature
```

2. **Unitarias Angular de la unidad** (archivos exactos de U2 y de las specs existentes que U2 amplía):

```bash
npx ng test --watch=false --include='src/app/terminal/terminal-view/terminal-header.models.spec.ts' --include='src/app/terminal/terminal-view/system-status-chip.component.spec.ts' --include='src/app/terminal/terminal-view/gate-chip-group.component.spec.ts' --include='src/app/terminal/terminal-view/review-artifact-button.component.spec.ts' --include='src/app/terminal/terminal-view/quick-command-bar.component.spec.ts' --include='src/app/terminal/terminal-view/waiting-notice-bar.component.spec.ts' --include='src/app/terminal/terminal-view/agent-terminal-header.component.spec.ts' --include='src/app/terminal/terminal-view/terminal-window.component.spec.ts' --include='src/app/terminal/terminal-view/terminal-feedback.component.spec.ts' --include='src/app/terminal/terminal-view/terminal-api.models.spec.ts' --include='src/app/workspace/workspace-view/workspace-view.component.spec.ts'
```

3. **Observación de cobertura Angular de la unidad** (opcional, solo informativa; sin umbral de unidad; ejecutar como último comando, sin pasos después). Si sale con código distinto de cero solo por el umbral global de `karma.conf.cjs` con todas las pruebas seleccionadas pasando, se registra con los resultados de la unidad como «umbral de cobertura de suite completa»; no es una prueba fallida:

```bash
npx ng test --watch=false --code-coverage --include='src/app/terminal/terminal-view/**/*.spec.ts'
```

## Objetivos de cobertura esperados

- **Piso obligatorio de la organización/equipo**: **80 % de líneas** en la app Angular y en el servidor, verificado en CI antes de integrar a `main`. El piso lo mide Build and Test sobre la **suite completa del proyecto** (`npx ng test --watch=false --code-coverage` + `npm run verify:coverage` con `karma.conf.cjs`; `npm run test:server:coverage` con `--test-coverage-lines=80`), no las ejecuciones por unidad. No se rebaja ni se desactiva ningún umbral para que pase una ejecución por unidad.
- **Estrategia Standard (Test Strategy)**: 5–8 pruebas por componente + pruebas de integración en fronteras clave. Para U2:
  - `terminal-header.models.spec.ts` (puro): ≥ 8 casos (copy/estados de contexto y Gate, selección efectiva, `reviewArtifactState` habilitado/deshabilitado y tooltips, `buildNoticeText` 1/2+/manual/error, habilitación de comandos y detección `Request Changes: `, `normalizeArtifactPath`/ruta inválida, `classifyWidthClass` 640/1023/1024).
  - `system-status-chip.component.spec.ts`: ≥ 6 casos (loading, OK amplio, compacto enfocable con tooltip `aria-describedby`, parcial `n/d`, error total `CPU/RAM: No disponible`, `aria-label` por estado).
  - `gate-chip-group.component.spec.ts`: ≥ 6 casos (sin sesión, vacío, chips con nombre accesible `Gate: {stage}` y `aria-pressed`, selección por defecto del primero, clic/`Enter`/`Espacio` vs `Tab`, `Gate no detectado`, `Gate: error`).
  - `review-artifact-button.component.spec.ts`: ≥ 6 casos (habilitado y `aria-label` dinámico; tres tooltips deshabilitados con `aria-disabled="true"` sin `disabled` nativo y enfocable; ignora activaciones; emite `artifactPath`; recalcula al cambiar de Gate).
  - `quick-command-bar.component.spec.ts`: ≥ 6 casos (4 botones y etiquetas/aria-label; habilitación y tooltips sin sesión/sin Gate/modo manual/`unreadable`; `stateError` informativo; `respond` e `insertToXterm`; sin `[...]`).
  - `waiting-notice-bar.component.spec.ts`: ≥ 5 casos (`visible=false` no renderiza; `role="status"` + `aria-live="polite"`; pinta `text`; `error`/`mode`/`manualMode`/`gateCount`; sin controles interactivos).
  - `agent-terminal-header.component.spec.ts` (ampliada): ≥ 6 casos (dos filas, `h2` único, contexto en `loading`/`ok`/`no-intent`/`unreadable`, `Gate: ...` en carga, outputs `startRequested`/`gateSelected`/`reviewRequested`, `focusStartButton()`/`focusStatusChip()`).
  - `terminal-window.component.spec.ts` (ampliada): ≥ 10 casos (derivaciones de `AgentState`; selección efectiva; `openArtifact` → `SelectedDocumentService.select` + `Router.navigate` con `queryParams`; alerta de ruta inválida; `sendResponse` con `Approve\r`/`Looks correct\r`/`continue\r`, toast e historial; `Request Changes` inserta/foco/`commandSubmitted`/toast; fallo de envío con alerta y xterm conservado; `state-load` con `type='state-load'` y `retryStateLoad` que llama `getState()` y nunca `start()`; `metrics-load` degradado; `widthClass` por `ResizeObserver` y `disconnect`; foco tras reintento en compacto vs amplio; visibilidad del aviso).
  - `terminal-feedback.component.spec.ts` (ampliada): `state-load`/`metrics-load` → `Reintentar`; tipos base U1 conservan su acción.
  - `workspace-view.component.spec.ts` (ampliada): `returnToList()` con `/terminal` → `/terminal`; valor no permitido (`https://evil.example`) → `/intents`; permitidos previos intactos.
  - `features/terminal-header-context.feature` + steps: ≥ 10 escenarios BDD de los flujos de modelos puros de U2.

## Guía de mocks y stubs

- **Angular**: usar dobles de `TerminalApiClient` (`observe()`, `getState()`, `input()`, `start()`, `resize()`, `scheduleSlowNotice()` como espías), `ViewerDataService` (señal `activeSpace()` y `Subject` para `subscribeEvents()`/eventos), `TerminalPreferencesStore` (`lastLauncher()`, `history()`, `configure()`, `setLastLauncher()`, `addHistoryCommand()`), `TerminalXtermAreaComponent` (`insertCommand`, `focusTerminal`, `dimensions`) según el patrón ya usado en `terminal-window.component.spec.ts`. Para `Router` usar `provideRouter([])` y espiar `Router.navigate`; `SelectedDocumentService` puede usarse real (servicio en memoria) o con espía `select`. Para `ResizeObserver` definir un doble que capture el callback y permita disparar `contentRect.width` (640, 1023, 1024) y verificar `disconnect()`; no usar listeners de viewport.
- **BDD**: los pasos importan `terminal-header.models.ts` y `quick-commands.ts` directamente (sin Angular, sin servidor HTTP ni navegador).
- **Componentes presentacionales**: montar con `TestBed` pasando inputs con `fixture.componentRef.setInput(...)`, comprobar DOM y atributos ARIA (`role`, `aria-live`, `aria-pressed`, `aria-disabled`, `aria-describedby`, `title`, texto visible) y activar botones con `dispatchEvent(new MouseEvent('click'))`/`KeyboardEvent` según el patrón de los specs existentes.
- **Sin red real**: no llamar a `/api/agent*` ni `/api/file`; no abrir PTY, no usar `EventSource` real ni `localStorage` persistente.

## Gestión de datos de prueba

- Fixtures deterministas de `AgentState`/`AidlcContext`/`GatePending`/`SystemMetricSample` inline o en helpers de la spec (sin depender de archivos del intent ni de la hora actual): Gates con `id`/`stage` estables (`rough-mockups`, `requirements`), `artifactPath`/`artifactExists` explícitos, métricas OK/parcial/`null`/`available=false`, `contextState` `ok`/`no-intent`/`unreadable`, `gateState` `ok`/`manual`/`unreadable`, anchos 640/1023/1024.
- Textos esperados: exactamente el copy de `interaction-spec.md`/`frontend-components.md` (p. ej. `Gate: sin gates`, `Gate no detectado`, `Gate: error`, `Contexto AI-DLC: intent {intent}`, `Fase: {phase}  Etapa: {stage}`, `El agente espera tu respuesta: Approve / Request Changes`, `El agente espera tu respuesta: {N} Gates pendientes`, `Modo manual: responde con los comandos rápidos`, `No se pudo leer el estado de Gates (aidlc-state.md).`, `Respuesta enviada: {comando}`, `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.`, `No se pudo cargar el estado de la terminal.`, `Solo se pueden abrir rutas del proyecto.`, `No se pudo abrir la ruta indicada.`).
- Los tests no dejan archivos en el repositorio ni estado compartido entre specs; limpiar temporizadores/observers en `afterEach`/`ngOnDestroy`.
