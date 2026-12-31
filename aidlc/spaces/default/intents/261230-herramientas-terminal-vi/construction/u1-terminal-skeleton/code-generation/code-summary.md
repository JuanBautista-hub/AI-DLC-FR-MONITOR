# Code Summary — Code Generation (u1-terminal-skeleton)

## Archivos creados

**Backend**
- `server/services/terminal-launcher-policy.ts` — política pura de allowlist (`ALLOWED_LAUNCHERS`, `normalizeCommand`, `validateLauncher`): solo `''`, `opencode`, `claude`, `kiro-cli` por coincidencia exacta; rechaza mayúsculas, caracteres adicionales, espacios exteriores, solo-espacios y valores no cadena; `command` ausente se normaliza a `''`.
- `server/services/terminal-metrics.ts` — `createSystemMetricsProvider`: RAM `(1 - freemem/totalmem) × 100` redondeada 0–100; CPU por delta de `os.cpus()` con primera muestra `cpuPct: null`; fallo total `available: false` sin lanzar.
- `server/services/terminal-context.ts` — `createTerminalContextProvider`: `AidlcContext` (`ok`/`no-intent`/`unreadable`), `GatePending` solo para etapas `[?]` de `## Stage Progress` (id y stage = slug), `gateState` (`ok`/`manual`/`unreadable`), resolución del artefacto `.md` más reciente de la carpeta de la etapa (inception) o de `<record>/construction/*/<stage>/` en Construction, confinado a la raíz y en solo lectura.

**Pruebas BDD**
- `features/terminal-launcher-allowlist.feature` y `features/steps/terminal-launcher-allowlist.steps.ts` — escenarios dados/cuando/entonces de allowlist (permitidos y rechazos).
- `features/terminal-preferences.feature` y `features/steps/terminal-preferences.steps.ts` — escenarios de último lanzador, historial (más reciente primero, tope 20), clave namespaced y degradación.

**Pruebas de servidor (`node:test`)**
- `server/tests/terminal-launcher-policy.test.js`
- `server/tests/terminal-routes.test.js` (ruta HTTP + PTY simulado: 400 RFC 9457 con `type`/`title`/`status`/`detail`/`instance`, sin tocar PTY; 403 origen/token; 400 JSON/límites/`cwd`; 409 input; stop 200/500; `GET /api/agent` extendido y `/api/agent/files`)
- `server/tests/terminal-metrics.test.js`
- `server/tests/terminal-context.test.js`

**Frontend (Angular standalone + signals, `src/app/terminal/terminal-view/`)**
- `terminal-preferences.models.ts` (+ `.spec.ts`) — funciones puras: saneado de `space`/`projectKey`, clave `aidlc-viewer:terminal:<space>:<projectKey>`, parseo tolerante, historial con tope 20 más reciente primero.
- `terminal-preferences.store.ts` (+ `.spec.ts`) — único acceso a `localStorage`, signals, degradación (no disponible/corrupto/cuota) conservando último lanzador válido.
- `terminal-api.models.ts` (+ `.spec.ts`) — tipos `AgentState`/`Problem`/lanzadores y adaptadores.
- `terminal-api-client.service.ts` (+ `.spec.ts`) — HTTP `/api/agent*`, normalización de errores base C4 (`allowlist`, `connection`, `session-start`, `unknown`), suscripción a `SharedEventStream` compartido, re-consulta con `auditTime(150)` + dedupe en vuelo, reconexión → re-consulta, aviso de 5 s cancelable.
- `terminal-feedback.component.ts` (+ `.spec.ts`) — alerta inline `role="alert"` con acción (`Elegir lanzador`/`Reintentar`) y confirmaciones `aria-live="polite"`.
- `launcher-menu.component.ts` (+ `.spec.ts`) — `role="menu"`/`menuitem`, lanzadores permitidos, `(Último)` con check, historial accionable (inserta sin enviar), estado con sesión activa (`aria-disabled` + tooltip), vacío/carga, teclado/ARIA.
- `agent-terminal-header.component.ts` (+ `.spec.ts`) — cabecera base con `[> Iniciar]` y `h2` `Terminal del agente`.
- `terminal-xterm-area.component.ts` (+ `.spec.ts`) — xterm + `FitAddon`, estados `idle`/`loading`/`active`/`error` con copy exacto, `commandSubmitted`, `retry`, sin detener el PTY al destruir.
- `terminal-window.component.ts` (+ `.spec.ts`) — contenedor dueño de `TerminalUiState` (C3), máquina de estados `idle`/`loading`/`active`/`error`, `sessionActive` independiente, flujo de inicio/último lanzador, error/reintento/foco, `role="dialog"` y controles dependientes de sesión `aria-disabled`.

## Archivos modificados

- `server/services/agent.ts` — revalidación de allowlist con `TerminalLauncherPolicy`, normalización de `command` ausente → `''` y confinamiento de `cwd` a `projectRoot`.
- `server/routes/terminal-routes.ts` — validación de allowlist antes de `agent.start`, problemas RFC 9457 con `instance` (incluidos 5xx con causa solo en consola), composición extendida de `GET /api/agent` (info, buffer, files, metrics, context, gates, gateState) con proveedores en bloques aislados, `GET /api/agent/files` con `sameOrigin`.
- `server/routes/route-adapters.ts` — cableado de política, proveedor de métricas y proveedor de contexto.
- `server/tests/agent.test.js` — ampliado con los casos de allowlist, `command` ausente y `cwd` confinado.
- `src/app/terminal/terminal-view/agent-terminal.component.ts` — refactorizado como contenedor de `TerminalWindow` manteniendo el selector `app-agent-terminal` y su contrato (`token`, `closed`).
- `src/app/terminal/terminal-view/agent-terminal.component.spec.ts` — ajustado a la nueva descomposición.
- `src/app/terminal/terminal-view/terminal-view.component.ts` — pasa `[projectRoot]="project"` a `app-agent-terminal`.
- `public/tailwind.css` — regenerado por `npm run build:css` durante la verificación de builds (salida generada existente).

## Decisiones clave de implementación

- Allowlist exacta en una única fuente (`terminal-launcher-policy.ts`), aplicada en `TerminalHttpApi` y revalidada en `TerminalSession`; `command` ausente/`''` abre shell sin inyectar nada (BR1.1–BR1.4).
- `GET /api/agent` compone el estado extendido en un solo ciclo; métricas y contexto corren en bloques `try/catch` independientes y degradan a valores explícitos sin tumbar la respuesta (NFR5.2, NFR4.2).
- El artefacto del Gate se resuelve como `.md` más reciente de la carpeta de la etapa (inception) o de `construction/*/<stage>` en Construction, confinado a la raíz y con desempate determinista (BR3.3, Q4).
- Preferencias namespaced y funciones puras separadas del servicio para probarlas sin navegador y validar la degradación (BR5.6–BR5.8).
- `TerminalApiClient` reutiliza la conexión SSE compartida (`SharedEventStream`/`ViewerDataService`) sin abrir `EventSource` propios, con `auditTime(150)` y dedupe; los tipos de error base de U1 siguen C4 (`allowlist`, `connection`, `session-start`, `unknown`); `state-load`/`metrics-load` se dejan a la extensión de U2.
- El refactor mantiene los selectores/contratos existentes de `app-agent-terminal` y la integración con `TerminalViewComponent`; sin dependencias runtime nuevas ni cambios en CI.

## Resumen de pruebas y cobertura

- BDD: `features/terminal-launcher-allowlist.feature` y `features/terminal-preferences.feature` — 19 escenarios / 270 pasos en verde; suite BDD completa 226 escenarios / 3635 pasos en verde.
- Servidor (unidad): 42/42 en verde (`terminal-launcher-policy`, `terminal-routes`, `terminal-metrics`, `terminal-context`, `agent`); suite completa `npm run test:server` 242/242 en verde.
- Angular (unidad): `npx ng test --watch=false --include='src/app/terminal/terminal-view/**/*.spec.ts'` 174/174 en verde (tras la reparación de la revisión); suite completa Angular 749/749 en verde.

## Reparación tras la revisión adversarial (iteración 1)

Se corrigieron los hallazgos de la revisión 1: ciclo de vida de xterm al salir/volver de `active` con prueba `active → idle → active`; `ResizeObserver` + `FitAddon` y envío de `cols`/`rows` reales en `start` y `POST /api/agent/resize`; clasificación de `allowlist` solo por `type: /problems/launcher-not-allowed`; serialización FIFO de la entrada hacia el PTY; aviso de 5 s también en las re-consulta de estado tras SSE/reconexión; inputs `lastLauncher` y `history` de `TerminalWindow` con el store como valor por defecto. En `traceability.json`, AC3.3.1–AC3.3.3 quedan cedidos a `u2-header-context` (el botón `[Revisar artefacto]` y su apertura son de U2; U1 aporta la resolución backend `artifactPath`/`artifactExists`) y NFR5.1 apunta a `terminal-xterm-area.component.ts`.
- Cobertura informativa de la unidad (servidor, archivos `terminal-*.js`): 96,70 % de líneas (`terminal-launcher-policy` 100 %, `terminal-context` 96,38 %, `terminal-metrics` 96,77 %). El piso del 80 % de líneas en Angular y servidor está definido en el Testing Contract y lo verifica Build and Test sobre la suite completa; no se modificó ningún umbral.
- `npm run lint`: sin errores. `npm run build:server`, `npm run build:css`, `npm run build:app`: correctos. Prettier en todos los archivos de la unidad: en verde.

## Pruebas escritas no ejecutadas en esta etapa

- Suite E2E con Playwright: no existe en U1 (`@playwright/test` y la base E2E se entregan en U4); no se ejecutó.
- Pruebas de integración con servidor real y `node-pty` real: no se ejecutaron en esta etapa (las pruebas de ruta usan `PtyPort` falso); la verificación real del walking skeleton con `npm start` corresponde al checkpoint de construcción.

## Desviaciones y observaciones

- `npm run format:check:all` informa diferencias en archivos **preexistentes no tocados** por esta unidad (finales de línea CRLF del checkout Windows frente a `endOfLine: lf`); todos los archivos creados/modificados por la unidad pasan Prettier y no se reformateó ni relajó nada.
- El aviso de 5 s cubre la carga inicial y el inicio de sesión; el refresco SSE no arranca temporizador propio de 5 s en U1 (la rama `state-load` corresponde a la extensión de U2 según C4).
- Los pasos 1–16 del plan quedaron marcados en `code-generation-plan.md`; el Step 16 de documentos (`code-summary.md`, `source-manifest.json`, `traceability.json`) se completó por el conductor conforme a la etapa.
