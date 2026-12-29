## Developer Code Scan Results

Escaneo **Focused scan / Minimal**, solo lectura de aplicación, realizado el 2026-12-29T14:34:40Z. Repositorio: `aidlc-viewer`; commit del snapshot: `a6bb7f9c977e515a785f5215fee728523c5ad33c`. No se ejecutaron aplicación, navegador, pruebas, builds ni instalaciones. Los cambios preexistentes en registros AI-DLC se conservaron.

Repetición del escaneo y síntesis el 2026-12-29T14:52:04Z después del nuevo snapshot sobre la lista exacta de 30 archivos: se releyeron completos esos 30 paths, sin ampliar cobertura. Se confirmó de nuevo el flujo de navegación, persistencia root, fan-out SSE, cierre de recursos locales y rehidratación PTY; no cambian H1/H2 ni las brechas de pruebas. El resultado de mint sigue siendo `bc5b402bece00aba5fc2cd21cbf9346acaa8385c`. El nuevo snapshot usa esa misma lista exacta (no los directorios padres) y `source_fingerprint: git:bc5b402bece00aba5fc2cd21cbf9346acaa8385c`; se conserva el mismo commit y la misma generación del store. Las ocho síntesis temáticas siguen siendo aplicables sin cambios de contenido; se refresca el Run Record del timestamp.

### Scan Coverage

- **Analyzed deeply**: los 30 archivos enumerados individualmente en `reverse-engineering-timestamp.md`, bloque `analyzed.paths`; todos pertenecen al snapshot `src,server,features,package.json,angular.json`. Incluyen rutas/configuración/shell Angular, Intents y Pipeline, ACL de actividad/aprobaciones, recordatorios, componentes de terminal, navegación y prueba del PTY; servidor HTTP, rutas overview/SSE/PTY/recordatorios, store SSE, sesión PTY y consulta Git; dos features de terminal y manifiestos npm/Angular.
- **Skimmed only**: `./` (cobertura anterior STALE demovida); `src/`, `src/app/`, `server/`, `server/routes/`, `server/services/`, `server/tests/`, `features/`, `features/steps/`, `src/app/terminal/terminal-view/acceptance/`; búsqueda de puntos SSE/ciclo de vida en `src/app/`; fragmentos `viewer-data.service.spec.ts:296-357` y `terminal-view.component.spec.ts:1255-1290`. Resto de conocimiento histórico preservado, no revalidado.
- **Left out**: dependencias `node_modules/`; outputs `dist/`, `coverage/`, CSS generado; caché `.angular/`, `.playwright-mcp/`; contenido ignorado `data/`, `backups/`, `.viewer-state.json*`, `.viewer-ai.json*`; `.git/`; instalaciones AI-DLC `.aidlc/`, `.kiro/`, `.opencode/` y workspace `aidlc/` como código de producto (solo se leyeron instrucciones y artefactos necesarios); fixtures temporales `server/tests/.activity-*/`. `public/`, `web/`, `scripts/`, `.github/`, README y configuraciones fuera del snapshot no se abrieron para análisis profundo.

### Packages Found

- `aidlc-viewer@1.0.0`: aplicación local Node/Express + SPA Angular, TypeScript; un `package.json`, sin workspaces npm declarados.
- La superficie actual incorpora rutas `live`, `codekb`, `design` y terminal de agente embebida, ausentes o descritas como inexistentes en la base histórica. Solo las dependencias relevantes al retorno de terminal se revalidaron.

### Build System

- **Type**: npm; Angular CLI y TypeScript para servidor; Tailwind CLI para CSS.
- **Config Files**: `package.json:6-29`, `angular.json:16-77`. Otros tsconfig, Karma y lint solo se identificaron por listado/manifiesto/base histórica.
- **Build Dependencies**: `prestart` compila CSS + SPA; `start` compila servidor y ejecuta `dist/server.js`; SPA con base `/app/`. No se ejecutaron.

### APIs Discovered

- API HTTP y SSE, no WebSocket en el trayecto inspeccionado.
- `/api/overview?edited=1` carga token, proyecto, intents y archivos; `/api/ls` carga árbol; `/api/agent/file` lee/edita/previsualiza.
- `/api/events` abre una conexión persistente **por cada suscripción**, no una conexión compartida aunque el servicio sea singleton.
- `/api/pre-construction/events?intent=...` mantiene un segundo tipo de stream por `fetch`, con token.
- `/api/agent`, `/start`, `/input`, `/resize`, `/stop`: sesión PTY independiente del ciclo de vida de la vista.
- Contratos, autorización y referencias: `api-documentation.md`.

### Frameworks & Libraries

Versiones declaradas, no versiones instaladas verificadas: Angular `^20.3.0`, CDK `~20.2.0`, RxJS `^7.8.2`, Express `^5.3.0`, xterm `^5.5.0`, addon-fit `^0.10.0`, node-pty `^1.1.0`, TypeScript `~5.9.3`. Inventario completo histórico en `technology-stack.md`; manifiesto actual leído.

### Test Coverage

- **Test Directories**: `src/app/**/*.spec.ts`, `src/app/terminal/terminal-view/acceptance/`, `server/tests/`, `features/steps/`.
- **Test Frameworks**: Karma/Jasmine, `node:test`, Cucumber/Gherkin español.
- **Coverage Config**: scripts presentes; servidor exige `--test-coverage-lines=80` (`package.json:15`), Angular usa Karma (`angular.json:68-76`) y script `verify:coverage`. Cobertura real y configuración externa no medidas/revalidadas.
- `terminal-navigation.spec.ts:15-99` cubre salida a `/project`, no ida y vuelta `/terminal → /intents → /terminal` con shell y servicios reales.
- `agent-terminal.component.spec.ts:18` sustituye SSE por `EMPTY`: no puede detectar saturación de conexiones. El fragmento `viewer-data.service.spec.ts:309-355` prueba una suscripción y cambio de space, no varios consumidores simultáneos.
- El fragmento `terminal-view.component.spec.ts:1260-1290` comprueba recuperación en `open` y precedencia de ediciones; no cuenta streams globales.

### Code Quality Indicators

- **Linting**: scripts ESLint y Prettier presentes (`package.json:21-26`); archivos de configuración localizados, no revalidados fuera del snapshot.
- **CI/CD**: conocimiento histórico preservado; no se releyó `.github/workflows/ci.yml`. No afirmar estado verde ni ejecución CI actual.
- **Documentation**: base anterior amplia preservada como histórica. Sus afirmaciones de inexistencia de recordatorios/Mermaid Angular y sus recuentos ya no describen el área actual.

### Technical Debt Signals

#### H1 — causa candidata principal: saturación de conexiones HTTP por fan-out SSE

**Confirmado por código:**

1. `ViewerDataService` es root (`src/app/intents/services/viewer-data.service.ts:56`), pero `subscribeEvents()` construye un observable frío y ejecuta `new EventSource(url)` por suscriptor (`116-148`). No hay multicast ni referencia compartida; `onerror` deja reconexión nativa y el cierre solo ocurre al cancelar cada suscripción.
2. `AppShellComponent` persiste alrededor de `<router-outlet>` (`src/app/app-shell/app-shell.component.ts:162-169`), inicia aprobaciones (`301-305`) y llama a recordatorios al seleccionarse un intent (`268-272`).
3. Aprobaciones mantiene un SSE root (`approvals-state.service.ts:29,60-64,163-185`); `ApprovalsDataService:55-58` delega, pero no comparte la conexión.
4. Al entrar en Intents se carga `ViewerStateService` (`intents-view.component.ts:25-38`); su SSE root continúa después de abandonar la vista (`viewer-state.service.ts:23,121-126,164-184`). La selección preferida (`intents-view.component.ts:28-34`, también Pipeline `209-214`) activa recordatorios en el shell.
5. `PreConstructionRemindersService` root abre otro SSE general (`pre-construction-reminders.service.ts:52,196-198,377-386`) y un stream persistente separado por `fetch` (`389-429`). El banner oculto no desuscribe; su visibilidad es solo plantilla (`pre-construction-banner.component.ts:24`).
6. Al volver a Terminal se recrean dos conexiones: una propia en `TerminalViewComponent` (`terminal-view.component.ts:1573-1614`) y otra en `TerminalAgentsComponent` vía ActivityDataService (`terminal-agents.component.ts:106-121`; `activity-data.service.ts:49-52`).
7. Resultado estático, suponiendo intent seleccionable y streams establecidos: **cuatro streams root persistentes tras Intents + dos de la vista Terminal = seis conexiones largas al mismo origen**. Abrir el PTY suma otra (`agent-terminal.component.ts:283-296`). Otras pestañas/clientes podrían sumar más.
8. El servidor usa `node:http.createServer`, no HTTP/2 (`server/app.ts:3,15-25`); `/api/events` y Pre-Construction mantienen respuestas abiertas y heartbeat (`store.ts:274-302`; `pre-construction-routes.ts:273-313`).
9. El overview de terminal no tiene timeout (`terminal-view.component.ts:1649-1727`): pone `overviewLoading=true` y solo lo limpia en next/error. Un HTTP esperando conexión puede dejarlo cargando, sin error observable todavía.

**Inferencia, no reproducción:** este reparto alcanza el límite habitual de seis conexiones HTTP/1.1 por origen de navegadores y encaja con que la primera visita funcione y el regreso quede sin datos. No se midieron protocolo efectivo del navegador, límites reales, sockets, tiempos, HAR ni solicitudes pendientes; el orden de apertura también importa. No se declara causa raíz demostrada ni fuga por ausencia de `close()` en Terminal: ambos componentes de la vista sí limpian sus recursos al destruirse. El defecto candidato es la multiplicación de streams independientes y su convivencia con servicios root, no que Angular reutilice un xterm dispuesto.

#### H2 — factores secundarios y alternativas

- Overview se solicita en `ngOnInit` y otra vez en SSE `onopen` (`terminal-view.component.ts:1578,1607-1609`); las respuestas antiguas se ignoran por contador, pero el HTTP previo no se cancela. Aumenta presión de peticiones; no demuestra por sí solo bloqueo infinito.
- La consulta Git tiene timeout de 2500 ms y deduplicación in-flight (`server/services/git-edited-files.ts:8-12,31,55-57`); menor candidato que la cola del navegador para un cuelgue indefinido, aunque `aidlc.listIntents` y FS posteriores no se perfilaron (`workspace-routes.ts:80-98`).
- `canDeactivate` puede impedir salir mientras `editor.busy` o al cancelar confirmación (`terminal-view.component.ts:1616-1625`); distinguir navegación rechazada de URL realmente cambiada.
- xterm se crea en `ngAfterViewInit`, y al destruirse cancela frame/observer/SSE/dispose (`agent-terminal.component.ts:257-309`); no se llama a stop del PTY. La sesión backend es singleton con buffer (`agent.ts:44-70,327-349`) y GET `/api/agent` la rehidrata (`terminal-routes.ts:29-33`). La vista principal inicialmente ni monta xterm (`terminal-view.component.ts:193-195,1203`).
- Recomendación de investigación posterior, no implementación aprobada: regresión con múltiples consumidores SSE reales y navegación de ida/vuelta conservando el inyector root; verificar número de conexiones, recarga del overview y del árbol, cierre al último consumidor, reconexión, space y recepción de eventos. Si hace falta demostración de cola de red, navegador HTTP/1.1 real; los mocks de HttpTestingController no simulan su pool.

## Handoff Summary

- **Intent-relevant finding**: H1 es la causa candidata más consistente con el recorrido reportado: observable SSE frío por consumidor + cuatro streams root después de Intents + dos al regresar a Terminal; referencias exactas arriba. Ciclo de destrucción local presente; no atribuir el fallo a un xterm singleton reutilizado.
- **Risks / follow-up**: no hay reproducción ejecutada; confirmar conexiones HTTP/1.1 y peticiones bloqueadas antes de llamar a H1 causa raíz. Preservar reconexión, aislamiento por space, edición/borradores, aprobaciones, recordatorios y sesión PTY viva. La cobertura previa `./` STALE se demueve a shallow; prosa fuera del foco se conserva, sin certificarla nuevamente. No se cambiaron fuentes ni se ejecutaron pruebas/builds.
