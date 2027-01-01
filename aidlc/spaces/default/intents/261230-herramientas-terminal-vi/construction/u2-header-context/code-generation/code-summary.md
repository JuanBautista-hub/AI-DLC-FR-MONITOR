# Resumen de código — u2-header-context

## Archivos creados

- `src/app/terminal/terminal-view/terminal-header.models.ts` — tipos y funciones puras de U2 (copy exacto, `classifyWidthClass`, `metricsChipState`, `contextLines`, `gateGroupState`, `effectiveGateId`, `buildGateChipLabel`/`gateTooltip`, `reviewArtifactState`, `normalizeArtifactPath`/`isArtifactPathAllowed`, `artifactQueryParams`, `noticeVisible`/`buildNoticeText`, `quickCommandsState`, `isRequestChangesSubmitted`, `stateLoadProblem`, catálogo fijo `QUICK_COMMAND_BAR_COMMANDS` y `quickCommandAriaLabel`).
- `src/app/terminal/terminal-view/terminal-header.models.spec.ts`
- `src/app/terminal/terminal-view/system-status-chip.component.ts` (+ `.spec.ts`)
- `src/app/terminal/terminal-view/gate-chip-group.component.ts` (+ `.spec.ts`)
- `src/app/terminal/terminal-view/review-artifact-button.component.ts` (+ `.spec.ts`)
- `src/app/terminal/terminal-view/quick-command-bar.component.ts` (+ `.spec.ts`)
- `src/app/terminal/terminal-view/waiting-notice-bar.component.ts` (+ `.spec.ts`)
- `features/terminal-header-context.feature` — 28 escenarios BDD en español sobre los modelos puros.
- `features/steps/terminal-header-context.steps.ts` — pasos con carga diferida de `terminal-header.models.ts` sin Angular ni navegador.

## Archivos modificados

- `src/app/terminal/terminal-view/agent-terminal-header.component.ts` (+ `.spec.ts`) — cabecera en dos filas, contexto AI-DLC, composición de `SystemStatusChip`, `GateChipGroup` y `ReviewArtifactButton`, selección efectiva de Gate, outputs `gateSelected`/`reviewRequested` y `focusStatusChip()`.
- `src/app/terminal/terminal-view/terminal-window.component.ts` (+ `.spec.ts`) — derivaciones `computed` sobre `AgentState`, señal `widthClass` con `ResizeObserver` y desconexión en `ngOnDestroy`, `selectGate`, `openArtifact` (validación de ruta + `SelectedDocumentService.select` + `Router.navigate` a `/workspace` con `returnTo=/terminal`), `sendResponse` por el pipeline FIFO de U1, `insertRequestChanges`, ampliación de `recordCommand`, `retryStateLoad()` y construcción de `state-load`, foco tras reintento según ancho y wiring de la barra de avisos/comandos.
- `src/app/terminal/terminal-view/terminal-feedback.component.ts` (+ `.spec.ts`) — `actionLabel()` devuelve `Reintentar` también para `state-load` y `metrics-load`, conservando los tipos base de U1.
- `src/app/terminal/terminal-view/terminal-api.models.ts` (+ `.spec.ts`) — ampliación aditiva de `TerminalErrorType` con `'state-load' | 'metrics-load'`; `classifyTerminalError` sin cambios.
- `src/app/terminal/terminal-view/agent-terminal.component.spec.ts` — añade `provideRouter([])` al TestBed por la inyección de `Router` en `TerminalWindowComponent`.
- `src/app/workspace/workspace-view/workspace-view.component.ts` (+ `.spec.ts`) — allowlist de `returnTo` ampliada con `/terminal` (fallback `/intents`).

No se modificó `server/`, `/api/file`, `package.json`, configuración de Karma/Cucumber/Prettier/ESLint ni `.github/workflows/ci.yml`. No se añadieron dependencias.

## Decisiones clave

- **Copy y estados centralizados** en `terminal-header.models.ts`; los componentes presentacionales son `standalone` con `ChangeDetectionStrategy.OnPush` y solo `input()`/`output()`/signals, sin servicios ni acceso a almacenamiento.
- **Nombre accesible del chip de Gate** = texto visible `Gate: {stage}` (sin `aria-label` sustituto); `Gate pendiente: {stage}` como `title`. El chip seleccionado lleva `aria-pressed="true"`, `fa-check` y borde marcado.
- **Deshabilitados enfocables** (`ReviewArtifactButton`, `QuickCommandBar`): `aria-disabled="true"` sin `disabled` nativo, con `aria-describedby` al tooltip visible (`role="tooltip"`), ignorando clic/`Enter`/`Espacio`.
- **Señal única `widthClass`** en `TerminalWindowComponent` con un `ResizeObserver` sobre la ventana (medida inicial por `getBoundingClientRect`, actualización por `contentRect.width`, desconexión en `ngOnDestroy`); sin listeners de viewport ni media queries de viewport. Alimenta el chip compacto y el foco posterior a `state-load` (`compact` → chip, `wide` → `[> Iniciar]`).
- **`WaitingNoticeBar`** usa exactamente las entradas C4 (`visible`, `text`, `error`, `mode`, `gateCount`, `gateState`, `manualMode`) y mantiene `manualMode = (gateState === 'manual')` sin plegar `unreadable`.
- **`state-load`/`metrics-load`** como tipos aditivos de `TerminalErrorType`; el fallo de `GET /api/agent` (carga inicial o refresco SSE) produce `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.', status }`; `retryStateLoad()` repite `getState()` y nunca llama a `start()`.
- **Envío de respuestas** por el mismo pipeline FIFO de entrada de U1 (`POST /api/agent/input`); éxito → historial + toast `Respuesta enviada: {label}`; fallo → alerta exacta sin historial y sin tocar la línea de xterm. `Request Changes` solo inserta el prefijo y enfoca xterm; la confirmación `Respuesta enviada: Request Changes` se fija cuando `commandSubmitted` recibe una línea con texto no blanco tras el prefijo.
- **Apertura de artefacto**: doble comprobación (botón habilitado solo con sesión, `gateState='ok'`, `artifactPath` no vacío y `artifactExists=true`; `openArtifact` verifica coincidencia exacta con el Gate seleccionado, ruta normalizada y `isSafeDocumentPath`), luego `SelectedDocumentService.select` + `Router.navigate(['/workspace'], { queryParams })` con `returnTo: '/terminal'`.

## Pruebas y verificación ejecutadas (alcance de la unidad)

| Comando | Resultado |
|---|---|
| `npx cucumber-js features/terminal-header-context.feature` | **28 escenarios / 445 pasos — todos en verde** (Rojo previo registrado antes de crear los modelos: 27 escenarios fallidos + 1 indefinido por el `/` de Cucumber Expressions, corregido; luego verde tras implementar `terminal-header.models.ts`). |
| Comando unitario Angular exacto de `unit-test-instructions.md` (11 `--include`) | **140 pruebas — 140 SUCCESS** (0 fallos), re-ejecutado tras Prettier. |
| Specs relacionadas existentes (`agent-terminal.component.spec.ts`, `terminal-view.component.spec.ts`, `terminal-navigation.spec.ts`, `acceptance/**/*.spec.ts`) | **71 pruebas — 71 SUCCESS**. |
| `npm run lint` | Verde. |
| `npx prettier --write` sobre los archivos nuevos/modificados de U2 + `npm run format:check:all` | Verde («All matched files use Prettier code style!»). |
| `npm run build:app` | Verde con `strictTemplates` (solo el aviso preexistente NG8102 en `document-content.component.ts`, archivo no tocado por U2). |

- **Cobertura**: no se ejecutó la medición de cobertura ni el piso del 80 % de líneas de la suite completa en esta unidad (lo mide **Build and Test** con `ng test --code-coverage` + `npm run verify:coverage` y `npm run test:server:coverage`). No se modificaron umbrales ni configuración. La observación opcional de cobertura por unidad del documento de instrucciones no se ejecutó.
- **Pruebas escritas no ejecutadas**: ninguna de las pruebas escritas por U2 quedó sin ejecutar; la suite completa del proyecto (resto de specs Angular y tests de servidor) no se ejecutó aquí por diseño (corresponde a Build and Test).

## Desviaciones y notas

- Se añadieron en `terminal-header.models.ts` helpers puros adicionales a los nombrados en el plan (`metricsChipState`, `contextLines`, `gateGroupState`, `noticeVisible`, `artifactQueryParams`, `quickCommandAriaLabel`, `ARTIFACT_NAVIGATION_PATH`, `ARTIFACT_RETURN_TO`, `WIDE_MIN_WIDTH_PX`) para compartir la lógica entre componentes, BDD y pruebas sin duplicarla; no introducen entidades, campos persistidos ni llamadas de red nuevas.
- El «estado ocupado breve» del botón de respuesta inmediata (F4.3) no se implementó con señal local ni temporizador para respetar la restricción de «0 temporizadores nuevos» de U2; el foco permanece en el botón pulsado y la confirmación/error se reflejan en `TerminalFeedback`.
- Los componentes extendidos de U1 (`TerminalWindowComponent`, `TerminalFeedbackComponent`) conservan su estrategia de detección original; los cinco componentes nuevos y `AgentTerminalHeaderComponent` usan `OnPush`.
- Se actualizaron expectativas existentes afectadas por cambios funcionales intencionales de U2: el fallo de carga/refresco ahora muestra el copy fijo `No se pudo cargar el estado de la terminal.` (antes exponía el `detail` del problema), y el test de `ResizeObserver` de xterm ahora convive con el observador de ancho de la ventana.
- Trazabilidad: `AC3.1.1` se registra `N/A` con destino `u1-terminal-skeleton`; los criterios de US5.x, US7.2–US7.5 y la parte de US7.1 con destino de traza en U3 se registran `N/A` con destino `u3-window-tools`, sin atribuir alcance ajeno a U2.
