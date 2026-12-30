# Code Quality Assessment

## Hallazgos actuales — herramientas-terminal-vi (2026-12-30)

Escaneo estático focalizado, sin pruebas/builds ni reproducción. La evidencia está en `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/reverse-engineering/developer-scan.md` y en `reverse-engineering-timestamp.md`.

### Corrección del hallazgo histórico H1

- **H1 (retorno-terminal) queda resuelto en el código actual**: `ViewerDataService` delega todas las suscripciones en una única instancia de `SharedEventStream` (`viewer-data.service.ts:62-71,127-135`), que abre un `EventSource` al primer consumidor, lo comparte, cambia de space (`/api/events?space=...`) y lo cierra al bajar de cero consumidores (`shared-event-stream.ts:16-105`). Las pruebas `shared-event-stream.spec.ts` y `retorno-terminal.feature` verifican conexión única, cierre al último, cambio de space y ausencia de callbacks tardíos. La afirmación histórica de "una conexión por suscriptor" ya no aplica; la prosa histórica se conserva abajo como referencia.

### Brechas frente al intent activo (`herramientas-terminal-vi`)

- **SC-01 / B-01 — allowlist en `/api/agent/start` ausente**: `server/routes/terminal-routes.ts:49-62` lee `{ cwd?, cols?, rows?, command? }` (límite 64 KB) y llama a `agent.start(body || {})` sin validar `command`. `server/services/agent.ts:210-272` acepta `command` como string, lo recorta y, si existe, lo inyecta en el shell abierto a los 400 ms (`term.write(command + '\r')`). La lista `TERMINAL_LAUNCHERS` (`terminal-launchers.ts:9-38`) solo restringe la UI y el cliente puede enviar cualquier otro `command`. `command-catalog.ts` implementa un catálogo allowlisted, pero para los runners de `/aidlc` del flujo CLI (`listRunners`, `buildLaunchCommand`); no está importado por `terminal-routes.ts` ni por `agent.ts`. No hay todavía un error RFC 9457 específico de launcher no permitido; `send()` normalizaría `{ error }` a `application/problem+json` si se añadiera la validación.
- **SC-03 / B-03 — chip CPU/RAM ausente**: no hay endpoint ni componente que exponga CPU/RAM mediante `node:os`; `terminal-routes.ts` solo devuelve `info`/`buffer`/`files`. En el servidor, `os` se usa únicamente en `lib/fs-utils.ts` (fuera del foco) para `homedir()`.
- **SC-04 / B-04 — contexto AI-DLC en header ausente**: el header de Terminal (`terminal-view.component.ts:63-191`) muestra cambio de espacio, `app-terminal-agents`, título, botones de terminal del agente y terminal externa; el contexto AI-DLC solo aparece como popover `file-location` del archivo abierto (intent/fase/etapa/unidad/bolt). No hay chips de Gate dinámicos ni botón "Revisar artefacto".
- **SC-05 / B-05 — aviso de espera ausente**: no existe señal, texto ni estado que indique "esperando tu respuesta" en Terminal ni en `AgentTerminalComponent`.
- **SC-06 / B-06 — herramientas xterm ausentes**: `AgentTerminalComponent` solo crea `Terminal` y `FitAddon` (`agent-terminal.component.ts:409-431`); no se declaran ni usan addons de búsqueda, enlaces de rutas o serialización/exportación de buffer. Las únicas acciones de buffer son la entrada/salida estándar y el buffer de backend que se reescribe al montar.
- **SC-07 / B-07 — historial/último launcher en `localStorage` ausente**: en terminal, `localStorage` solo persiste el borrador sin guardar (`DRAFT_STORAGE_KEY = 'aidlc-viewer:unsaved-draft'`) y el space activo (`aidlc-viewer.space`). No hay clave para último launcher ni historial de comandos; `terminal-launchers.ts` es estático y `AgentTerminalComponent.startWith` solo inicia con `launcher.command`.
- **SC-08 / B-08 — E2E Playwright ausente**: `package.json` no declara Playwright ni existe `playwright.config.*`/carpeta `e2e/`. Las pruebas de navegador actuales son specs de aceptación de Karma invocadas desde `rediseno-terminal.steps.ts`, no Playwright.

### Pruebas y cobertura relacionadas

- **Angular (Karma/Jasmine)**: `terminal-view.component.spec.ts` (1614 líneas) cubre árbol del intent, modal de intent, último modificado, despliegue de etapa actual, borradores locales, conflictos, pestañas, referencias Markdown, Mermaid, formatos, Windows Terminal, recuperación tras reconexión y cambio de space; `agent-terminal.component.spec.ts` (509) cubre inicio/detención, menú de launchers (`opencode`, `claude`, `kiro-cli`, `Otro`), PiP, minimizar/maximizar, arrastre, resize, cierre, comandos rápidos (incluido `Request Changes` como inserción) y errores; `terminal-agents.component.spec.ts`, `terminal-file.models.spec.ts`, `terminal-launchers.spec.ts`, `quick-commands.spec.ts` y `terminal-navigation.spec.ts` completan el área. `src/app/terminal/terminal-view/acceptance/` contiene 11 specs listados (no leídos íntegros).
- **SSE/ACL**: `shared-event-stream.spec.ts` (93) y `viewer-data.service.spec.ts` (376) y `viewer-state.service.spec.ts` (313) cubren multiplexación, cierre al último, cambio de space, eventos malformados, errores RFC 9457 y refresco de estado.
- **BDD**: `rediseno-terminal.feature` (13 escenarios), `archivo-terminal.feature` (10 escenarios + esquema de rutas restringidas), `retorno-terminal.feature` (3 escenarios) y `windows-terminal.feature` (4 escenarios/esquemas) con sus steps; los escenarios de terminal no cubren la validación backend de allowlist ni el aviso de espera. `package.json` no tiene dependencias de Playwright.
- **Nota de escaneo**: no se ejecutaron pruebas, builds ni programas (solo lectura); las cifras reales de cobertura no se han medido en este run.

### Calidad local del área

- **Fortalezas**: nombres claros; `terminal-files.ts` y `lib/http.ts` tienen contratos defensivos y bien comentados (confinamiento, O_NOFOLLOW, nlink, versión SHA-256, normalización RFC 9457); `SharedEventStream` está aislado y probado; `AgentTerminalComponent` separa la sesión PTY del backend de la emulación xterm y libera recursos en `ngOnDestroy`; `TerminalViewComponent` protege borradores ante conflictos, cambios de proyecto y cierre de pestaña.
- **Debilidades**: `terminal-view.component.ts` (2146 líneas) y `agent-terminal.component.ts` (882 líneas) son archivos grandes con plantilla y lógica mezcladas; el estado del editor son clases mutables (`FileEditor`/`FileTabs`) combinadas con signals; el cliente HTTP se usa directamente en `TerminalViewComponent`/`AgentTerminalComponent`; la allowlist de lanzadores está solo en UI; el contrato `/api/agent/start` no valida `command`; la persistencia local de terminal está dispersa (`DRAFT_STORAGE_KEY` y space). No se auditó deuda global fuera del foco, ciclos completos, vulnerabilidades ni cobertura.

## Evaluación histórica preservada

Lo siguiente conserva prosa de escaneos anteriores (2026-12-17 y 2026-12-29) fuera del foco. Recuentos, CI/configuraciones y conclusiones no se certifican otra vez. La afirmación histórica de ausencia de Pre-Construction/Mermaid ya no es vigente; el hallazgo H1 de SSE quedó resuelto con `SharedEventStream`.

## Test Coverage and Strategy

- **Servidor (`node:test`)**:
  - 33 archivos `server/tests/*.test.js` (actividad, aprobaciones, historial de aprobaciones, agente, privacidad/streaming IA, contexto de proyecto IA, aidlc, app, `archivo-terminal`, artefactos, watcher, workspace-routes, windows-terminal, store, files-save, fs-utils, http, mcp, project, raw, routes, domain-routes, service-ports, approval-history, etc.), más `history-fixture.js` y `coverage-redirect.cjs`.
  - `npm run test:server` compila y ejecuta `node --test "server/**/*.test.js"`.
  - `npm run test:server:coverage` ejecuta con `tsx/cjs`, `coverage-redirect.cjs`, `--experimental-test-coverage --test-coverage-include="server/**/*.ts" --test-coverage-lines=80`.
- **Angular (Karma + Jasmine)**:
  - Especificaciones junto a componentes/servicios/modelos (`*.spec.ts`) y specs de aceptación en `src/app/terminal/terminal-view/acceptance/` (toolbar compacto, historial de actividad, diálogos, alineación, scroll, etc.) y `ai-actions-route.spec.ts`, `terminal-navigation.spec.ts`.
  - Scripts: `test` (`ng test --watch=false --include='src/app/**/*.spec.ts'`), `test:intents`, `test:pipeline-document`, `test:approvals`.
  - Cobertura: `karma.conf.cjs` exige `lines: 80` global y escribe en `coverage/aidlc-viewer-app` (html, text-summary, lcov); `npm run verify:coverage` (`scripts/check-coverage.mjs`) lee `coverage/**/lcov.info` y falla por debajo de 80 %.
- **BDD (Cucumber + Gherkin en español)**:
  - 23 features en `features/`: `activity`, `ai-actions`, `ai-project-context`, `approvals`, `archivo-terminal`, `design-view`, `history-diff`, `intents`/`intents-entry`, `migration`, `pipeline`, `pre-construction`, `rediseno-terminal`, `retorno-terminal`, `tailwind-component-styles`, `tools-panel`, `windows-terminal`, `workspace-block-actions`, `workspace-edit-drafts`, `workspace-filters`, `workspace-navigation`, `workspace-tools`.
  - 22 step definitions en `features/steps/*.ts`; `cucumber.js` carga con `tsx/cjs`. Los escenarios validan adaptadores puros y, en algunos casos, servicios de servidor directamente (aprobaciones/historial, actividad, terminal-files), sin navegador.
- **CI (`.github/workflows/ci.yml`)**: ejecuta en `pull_request` y push a `main` (Ubuntu, Node 22, `CHROME_BIN`): `npm ci`, `npm run lint`, `npm run format:check:all`, `npx cucumber-js`, `npx ng test --watch=false --include='src/app/**/*.spec.ts'`, `npx ng test --watch=false --code-coverage`, `npm run verify:coverage`, `npm run test:server:coverage`, `npm run build:app`, `npm run build:css`.
- **Nota de escaneo**: las pruebas, coberturas y builds no se ejecutaron (escaneo de solo lectura); las cifras reales de cobertura no se han medido en este run.

## Linting and Formatting

- **ESLint 10** (`eslint.config.js`, flat config): reglas `no-undef` (off en `src/**/*.ts` porque TypeScript resuelve identificadores), `no-unused-vars` (args none, ignoreRestSiblings), `eqeqeq: smart`; `no-console` off. Cubre `server/**/*.js`, `server/**/*.ts`, `server.ts`, `src/**/*.ts`, `cucumber.js`. Script `npm run lint`.
- **Prettier 3.10** (`.prettierrc.json`): comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF. `.prettierignore`: `node_modules/`, `dist/`, `coverage/`, `.angular/`, `aidlc/`, `.aidlc/`, `public/`, `*.feature`, `package-lock.json`.
- Existen dos scripts: `format:check` (lista explícita de archivos) y `format:check:all` (globs de `src/app`, `server`, `features/steps`, configs y CI). El CI usa `format:check:all`; la lista de `format:check` puede quedarse desincronizada al añadir archivos.

## Documentation Quality

- `README.md` existe pero está parcialmente desactualizado: menciona `server.js` como entrada (el código actual es `server.ts` → `dist/server.js`), describe módulos antiguos (`config, aidlc, project, files...` sin la estructura `server/infra|lib|adapters|routes|services`) y no documenta la SPA Angular (`/app/`), workspace, asistente IA, terminal PTY, ni el endpoint MCP.
- Comentarios en español abundantes y útiles en el backend (contratos C1–C4, decisiones de unidades previas, motivos de seguridad y formato RFC 9457) y en el frontend (JSDoc de componentes/servicios, estados de vista). En el área focalizada, `shared-event-stream.ts`, `terminal-files.ts`, `command-catalog.ts`, `http.ts`, `agent.ts` y los componentes de terminal documentan decisiones relevantes.
- Los `.d.ts` de `server/` documentan tipos usados por los pasos BDD.
- Los escenarios BDD y descripciones de tests actúan como documentación viva de comportamiento.

## Code Quality Ratings

| Indicador | Valoración | Evidencia |
|---|---|---|
| Claridad de nombres | Good | Nombres descriptivos en inglés/semi-inglés para código; textos y comentarios en español; componentes con selectores `app-*`/`aidlc-*` kebab-case; `SharedEventStream`/`FileEditor` expresan su responsabilidad |
| Tamaño de funciones/archivos | Fair | Varios archivos superan ampliamente 300 líneas: `terminal-view.component.ts` (2146), `agent-terminal.component.ts` (882), `intent-view.models.ts` (543), `workspace-view.component.ts` (464), `tools-panel.component.ts` (459), `ai-providers.ts` (447), `content-view.component.ts` (445), `aidlc.ts` (428), `approval-history.ts` (425); `terminal-view.component.ts` concentra plantilla y lógica de muchas responsabilidades |
| Manejo de errores | Good | Errores tipados con `status`, RFC 9457 centralizado (`lib/http.ts`), `sendFailure` no filtra detalles internos, límites de cuerpo/tiempo/tamaño, degradación de `node-pty` y SQLite, captura de errores en SSE y componentes con estados de error/reintento. Pendiente: error específico de launcher no permitido en `/api/agent/start` |
| Presencia de pruebas | Good | Suite amplia en servidor, Angular y BDD; umbral 80 % de líneas en ambos lados y CI que ejecuta pruebas, lint, formato y builds; el área de terminal tiene specs unitarios amplios, aunque faltan pruebas de allowlist backend, CPU/RAM, contexto de header y E2E Playwright |
| Duplicación | Fair | Renderizado Markdown/seguridad repartido entre `document-view.models.ts` y servicios; lógica de listas/estados repetida entre vistas; cliente HTTP directo en `TerminalViewComponent`, `AgentTerminalComponent`, `ProjectPickerComponent` y `AiViewComponent` frente al patrón ACL de otras vistas |
| Código muerto | Fair | `IntentDetailComponent` conservado sin uso; UI heredada vanilla mantenida; `README.md` con referencias obsoletas; `public/tailwind.css` generado y versionado |

## Technical Debt and Risk Signals

- **Allowlist solo en UI**: `terminal-launchers.ts` no es una frontera de seguridad; `terminal-routes.ts`/`agent.ts` aceptan `command` libre y lo inyectan en el shell. Riesgo R-01 del intent vigente.
- **Doble UI y migración inconclusa**: SPA Angular en `/app/` convive con `public/index.html` y `public/viewer.html` (legado). Las rutas raíz redirigen a Angular, pero `/legacy`, `/view` y `/viewer.html` siguen activas; cualquier cambio de UX debe aplicarse solo en Angular según las prácticas del proyecto (la UI vanilla no debe usarse como patrón para trabajo nuevo).
- **Estilo de módulos mixto en servidor**: los `.ts` del servidor combinan `import`/`export` con `require`/`module.exports` y `tsconfig.server.json` usa `strict: false`; dificulta tipado estricto y mantenimiento.
- **`workflowOpen` posiblemente incorrecto**: `server/services/aidlc.ts:394` calcula `state.info.Status === 'In Progress'`, mientras los archivos de estado observados usan `Status: Running`; el detalle del intent puede marcar `workflowOpen: false` y ocultar etapa activa/métricas en curso.
- **Archivos grandes / baja cohesión**: `src/app/terminal/terminal-view/terminal-view.component.ts` (2146 líneas) mezcla plantilla extensa, gestión de pestañas, editor, zoom, referencias, SSE, aprobaciones y lanzamiento de Windows Terminal; `agent-terminal.component.ts` (882) mezcla xterm, PiP, drag/resize, menús y comandos rápidos.
- **Proyecto de ejemplo asumido en `getProjectInfo`**: `server/services/project.ts` busca `frontend/`, `src/<módulo>/<capa>`, `src/migrations`, `docker-compose.yml` y `.nvmrc`, una estructura que no coincide con la del propio visor (`src/app`, `server`) y puede devolver información vacía en proyectos actuales.
- **Secretos IA en almacenamiento local sin cifrado**: las claves de proveedores se guardan en `data/viewer.db` o `data/viewer.json` dentro de `ai.config`; el visor es local y nunca devuelve la clave en `/api/ai/config`, pero no hay cifrado en reposo ni gestor de secretos.
- **Dependencia nativa y runtime**: `node-pty` puede fallar al instalarse/compilarse; `node:sqlite` es experimental (requiere Node ≥ 22.5 aprox. y se silencia el warning), mientras `package.json` declara `node >= 18`.
- **Artefactos temporales en pruebas**: `server/tests/.activity-*/` presentes en el árbol y no ignorados en `.gitignore`; conviene limpiarlos o ignorarlos.
- **Listas duplicadas de formato/cobertura**: `format:check` enumera archivos manualmente; `scripts/karma.*.conf.cjs` duplican configuración de perfiles. Riesgo de desincronización.
- **`@typescript-eslint/parser` no declarado directa**: `eslint.config.js` lo requiere directamente pero no está en `devDependencies` (dependencia transitiva).
- **Sinergia con el intent activo**: faltan allowlist backend, chip CPU/RAM, contexto AI-DLC de header, aviso de espera, herramientas xterm, historial/último launcher y E2E Playwright; `SharedEventStream` ya está resuelto y probado. La CSP `sandbox` de `/raw` y las protecciones de archivos (`aidlc-state.md`, `memory.md`, `audit/`) son límites a respetar por las nuevas funcionalidades.

## Security and Safety Positives

- Verificación de `Host`/`Origin` (`sameOrigin`, `hostAllowed`, `trustedLocal`) en rutas sensibles y de escritura; token de visor por proceso para escrituras (`x-viewer-token`) y comprobación extra de loopback + `Origin` explícito + token en `/api/windows-terminal`.
- `resolveSafe` rechaza path traversal, segmentos ocultos y symlinks; `terminal-files.ts` añade `O_NOFOLLOW`, comprobación de `nlink`, realpath, hash de versión y escritura atómica; `artifact-history.ts` canoniza con `realpath` y valida hashes de revisión.
- Protección de archivos de solo lectura: `aidlc-state.md`, `memory.md` y `audit/` no editables desde la API de archivos ni desde la terminal; `terminal-files.ts` también excluye `node_modules`, credenciales, secretos, claves privadas y nombres de dispositivo Windows.
- Respuestas de error sin detalles internos en 5xx; el fallo de proveedor IA no registra contenido ni credenciales (`server/tests/ai-privacy.test.js`); CSP `sandbox` en `/raw` y previsualizaciones; límites de tamaño y tiempo en cuerpos, Git y proveedores IA.
- `terminal-file-routes.ts` revalida `root === config.projectRoot` tras leer el cuerpo para evitar carreras de cambio de proyecto; `pty-adapter.ts` pasa `x-edit-session` por variable de entorno (`VIEWER_EDIT_SESSION`) y `pty-adapter` no ejecuta shell con `shell:false` salvo el propio PTY.
