# Code Quality Assessment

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
  - 19 features en `features/`: `activity`, `ai-actions`, `ai-project-context`, `approvals`, `archivo-terminal`, `history-diff`, `intents`/`intents-entry`, `migration`, `pipeline`, `rediseno-terminal`, `tailwind-component-styles`, `tools-panel`, `windows-terminal`, `workspace-block-actions`, `workspace-edit-drafts`, `workspace-filters`, `workspace-navigation`, `workspace-tools`.
  - 19 step definitions en `features/steps/*.ts`; `cucumber.js` carga con `tsx/cjs`. Los escenarios validan adaptadores puros y, en algunos casos, servicios de servidor directamente (aprobaciones/historial, actividad), sin navegador.
- **CI (`.github/workflows/ci.yml`)**: ejecuta en `pull_request` y push a `main` (Ubuntu, Node 22, `CHROME_BIN`): `npm ci`, `npm run lint`, `npm run format:check:all`, `npx cucumber-js`, `npx ng test --watch=false --include='src/app/**/*.spec.ts'`, `npx ng test --watch=false --code-coverage`, `npm run verify:coverage`, `npm run test:server:coverage`, `npm run build:app`, `npm run build:css`.
- **Nota de escaneo**: las pruebas, coberturas y builds no se ejecutaron (escaneo de solo lectura); las cifras reales de cobertura no se han medido en este run.

## Linting and Formatting

- **ESLint 10** (`eslint.config.js`, flat config): reglas `no-undef` (off en `src/**/*.ts` porque TypeScript resuelve identificadores), `no-unused-vars` (args none, ignoreRestSiblings), `eqeqeq: smart`; `no-console` off. Cubre `server/**/*.js`, `server/**/*.ts`, `server.ts`, `src/**/*.ts`, `cucumber.js`. Script `npm run lint`.
- **Prettier 3.10** (`.prettierrc.json`): comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF. `.prettierignore`: `node_modules/`, `dist/`, `coverage/`, `.angular/`, `aidlc/`, `.aidlc/`, `public/`, `*.feature`, `package-lock.json`.
- Existen dos scripts: `format:check` (lista explícita de archivos) y `format:check:all` (globs de `src/app`, `server`, `features/steps`, configs y CI). El CI usa `format:check:all`; la lista de `format:check` puede quedarse desincronizada al añadir archivos.

## Documentation Quality

- `README.md` existe pero está parcialmente desactualizado: menciona `server.js` como entrada (el código actual es `server.ts` → `dist/server.js`), describe módulos antiguos (`config, aidlc, project, files...` sin la estructura `server/infra|lib|adapters|routes|services`) y no documenta la SPA Angular (`/app/`), workspace, asistente IA, terminal PTY, ni el endpoint MCP.
- Comentarios en español abundantes y útiles en el backend (contratos C1–C4, decisiones de unidades previas, motivos de seguridad y formato RFC 9457) y en el frontend (JSDoc de componentes/servicios, estados de vista).
- Los `.d.ts` de `server/` documentan tipos usados por los pasos BDD.
- Los escenarios BDD y descripciones de tests actúan como documentación viva de comportamiento.

## Code Quality Ratings

| Indicador | Valoración | Evidencia |
|---|---|---|
| Claridad de nombres | Good | Nombres descriptivos en inglés/semi-inglés para código; textos y comentarios en español; componentes con selectores `app-*`/`aidlc-*` kebab-case |
| Tamaño de funciones/archivos | Fair | Varios archivos superan ampliamente 300 líneas: `terminal-view.component.ts` (1226), `intent-view.models.ts` (543), `workspace-view.component.ts` (464), `tools-panel.component.ts` (459), `ai-providers.ts` (447), `content-view.component.ts` (445), `aidlc.ts` (428), `approval-history.ts` (425); `terminal-view.component.ts` concentra plantilla y lógica de muchas responsabilidades |
| Manejo de errores | Good | Errores tipados con `status`, RFC 9457 centralizado (`lib/http.ts`), `sendFailure` no filtra detalles internos, límites de cuerpo/tiempo/tamaño, degradación de `node-pty` y SQLite, captura de errores en SSE y componentes con estados de error/reintento |
| Presencia de pruebas | Good | Suite amplia en servidor, Angular y BDD; umbral 80 % de líneas en ambos lados y CI que ejecuta pruebas, lint, formato y builds |
| Duplicación | Fair | Renderizado Markdown/seguridad repartido entre `document-view.models.ts` y servicios; lógica de listas/estados repetida entre vistas; cliente HTTP directo en `TerminalViewComponent`, `ProjectPickerComponent` y `AiViewComponent` frente al patrón ACL de otras vistas |
| Código muerto | Fair | `IntentDetailComponent` conservado sin uso; UI heredada vanilla mantenida; `README.md` con referencias obsoletas; `public/tailwind.css` generado y versionado |

## Technical Debt and Risk Signals

- **Doble UI y migración inconclusa**: SPA Angular en `/app/` convive con `public/index.html` y `public/viewer.html` (legado). Las rutas raíz redirigen a Angular, pero `/legacy`, `/view` y `/viewer.html` siguen activas; cualquier cambio de UX debe aplicarse solo en Angular según las prácticas del proyecto (la UI vanilla no debe usarse como patrón para trabajo nuevo).
- **Estilo de módulos mixto en servidor**: los `.ts` del servidor combinan `import`/`export` con `require`/`module.exports` y `tsconfig.server.json` usa `strict: false`; dificulta tipado estricto y mantenimiento.
- **`workflowOpen` posiblemente incorrecto**: `server/services/aidlc.ts:394` calcula `state.info.Status === 'In Progress'`, mientras los archivos de estado observados usan `Status: Running`; el detalle del intent puede marcar `workflowOpen: false` y ocultar etapa activa/métricas en curso.
- **Archivos grandes / baja cohesión**: `src/app/terminal/terminal-view/terminal-view.component.ts` (1226 líneas) mezcla plantilla extensa, gestión de pestañas, editor, zoom, referencias, SSE, aprobaciones y lanzamiento de Windows Terminal.
- **Proyecto de ejemplo asumido en `getProjectInfo`**: `server/services/project.ts` busca `frontend/`, `src/<módulo>/<capa>`, `src/migrations`, `docker-compose.yml` y `.nvmrc`, una estructura que no coincide con la del propio visor (`src/app`, `server`) y puede devolver información vacía en proyectos actuales.
- **Secretos IA en almacenamiento local sin cifrado**: las claves de proveedores se guardan en `data/viewer.db` o `data/viewer.json` dentro de `ai.config`; el visor es local y nunca devuelve la clave en `/api/ai/config`, pero no hay cifrado en reposo ni gestor de secretos.
- **Dependencia nativa y runtime**: `node-pty` puede fallar al instalarse/compilarse; `node:sqlite` es experimental (requiere Node ≥ 22.5 aprox. y se silencia el warning), mientras `package.json` declara `node >= 18`.
- **Artefactos temporales en pruebas**: `server/tests/.activity-*/` presentes en el árbol y no ignorados en `.gitignore`; conviene limpiarlos o ignorarlos.
- **Listas duplicadas de formato/cobertura**: `format:check` enumera archivos manualmente; `scripts/karma.*.conf.cjs` duplican configuración de perfiles. Riesgo de desincronización.
- **`@typescript-eslint/parser` no declarado directa**: `eslint.config.js` lo requiere directamente pero no está en `devDependencies` (dependencia transitiva).
- **Sinergia con el intent activo**: no hay rastros de `optionalPreConstructionReminders`, vista Pre-Construction ni render Mermaid en Angular; Mermaid está disponible como asset vendor (`/vendor/mermaid.js`) y dependencia npm, pero no importado. La CSP `sandbox` de `/raw` y las protecciones de archivos (`aidlc-state.md`, `memory.md`, `audit/`) son límites a respetar por las nuevas funcionalidades.

## Security and Safety Positives

- Verificación de `Host`/`Origin` (`sameOrigin`, `hostAllowed`, `trustedLocal`) en rutas sensibles y de escritura; token de visor por proceso para escrituras (`x-viewer-token`) y comprobación extra de loopback + `Origin` explícito + token en `/api/windows-terminal`.
- `resolveSafe` rechaza path traversal, segmentos ocultos y symlinks; `terminal-files.ts` añade `O_NOFOLLOW`, comprobación de `nlink`, realpath, hash de versión y escritura atómica; `artifact-history.ts` canoniza con `realpath` y valida hashes de revisión.
- Protección de archivos de solo lectura: `aidlc-state.md`, `memory.md` y `audit/` no editables desde la API de archivos ni desde la terminal; `terminal-files.ts` también excluye `node_modules`, credenciales, secretos, claves privadas y nombres de dispositivo Windows.
- Respuestas de error sin detalles internos en 5xx; el fallo de proveedor IA no registra contenido ni credenciales (`server/tests/ai-privacy.test.js`); CSP `sandbox` en `/raw` y previsualizaciones; límites de tamaño y tiempo en cuerpos, Git y proveedores IA.
