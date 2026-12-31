# Code Generation Plan — u1-terminal-skeleton

## Summary

- Builds: allowlist de lanzadores en el backend, `GET /api/agent` extendido (CPU/RAM, contexto AI-DLC, Gates y artefacto), sesión PTY base y la ventana Angular base de la terminal del agente (menú Iniciar, preferencias, feedback, xterm y cabecera base)
- Touches: `server/services/terminal-*.ts`, `server/routes/terminal-routes.ts`, `server/services/agent.ts`, `server/routes/route-adapters.ts`, `server/tests/terminal-*.test.js`, `src/app/terminal/terminal-view/*`, `features/terminal-*.feature`, `features/steps/terminal-*.steps.ts`
- Tests: escenarios BDD de allowlist y preferencias, 5–8 pruebas unitarias por componente (node:test en servidor; Jasmine/Karma en Angular) e integración de la ruta HTTP con PTY simulado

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
  "input_sha256": "sha256:b4d8ccf4415f54d7903bd9ad1a9c241cb24c4b4988d63a6aa2e87a0b5925999a",
  "contract_sha256": "sha256:b4c1c6f09914a2e60d1a2c9a831964cd58576865fe20abb28610dcbb13d95d28"
}
```

## Alcance y contexto

Unidad: `u1-terminal-skeleton` (kind `service`, complejidad L) — walking skeleton de la terminal del agente. Historias: US1.1, US1.2, US2.1, US6.1, US6.2 y parte backend de US3.1/US3.2. Proyecto brownfield: se modifica en su sitio sin duplicar archivos. No se añaden dependencias runtime nuevas ni se toca el CI.

Fuentes de diseño: `functional-design/functional-spec.md`, `rules.md` (BR1–BR7), `entities.md`, `contract-summary.md` (C1–C3), `nfr-requirements/`, `nfr-design/`, `infrastructure-design/`, `requirements.md`, `unit-of-work.md`.

**Contracto de pruebas (Testing Contract, resuelto por la herramienta — autoritativo para la Parte 2):** metodología `custom`, orden: "Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD)". Estrategia Standard: 5–8 pruebas por componente + integración en fronteras clave. Piso del 80 % de líneas en Angular y servidor (lo verifica Build and Test sobre la suite completa). Lenguaje: español en textos visibles, mensajes de error y comentarios; originales en inglés en identificadores y claves.

## Pasos de implementación

- [x] **Step 1 — Estructura y configuración del proyecto.** Verificar la estructura existente (`server/`, `src/app/terminal/terminal-view/`, `features/`, `server/tests/`), el arranque local (`npm start`: `build:css`, `build:app`, `build:server`, `node dist/server.js`) y los scripts de pruebas. No se añaden dependencias runtime ni archivos de configuración nuevos (Angular/Tailwind/TS/ESLint/Prettier/cucumber ya cubren U1). Sin cambios en `.github/workflows/ci.yml`.

- [x] **Step 2 — Escenarios BDD primero (Red).** Crear `features/terminal-launcher-allowlist.feature` + `features/steps/terminal-launcher-allowlist.steps.ts` (escenarios dados/cuando/entonces para: lanzador permitido aceptado —`opencode`, `claude`, `kiro-cli`, cadena vacía—; lanzador rechazado con mayúsculas, caracteres adicionales, espacios exteriores, cadena de solo espacios y valor no cadena) y `features/terminal-preferences.feature` + `features/steps/terminal-preferences.steps.ts` (escenarios para: último lanzador e historial más reciente primero con tope 20 descartando el más antiguo; clave namespaced `aidlc-viewer:terminal:<space>:<projectKey>`; `localStorage` corrupto/no disponible degrada a estado vacío sin borrar último lanzador válido; nunca se persisten salida ni archivos). Apuntan a la política y a las funciones puras de preferencias (sin navegador). Ejecutar `npx cucumber-js` y registrar la salida fallida (Red) antes de implementar.

- [x] **Step 3 — Política de allowlist (TDD servidor).** Escribir primero `server/tests/terminal-launcher-policy.test.js` (permitidos `''`, `opencode`, `claude`, `kiro-cli`; rechazos `OpenCode`, `claude; algo`, `" opencode "`, `"   "`, números/objetos; normalización de `command` ausente → `''`) y verlo fallar; implementar `server/services/terminal-launcher-policy.ts` (`ALLOWED_LAUNCHERS`, `normalizeCommand`, `validateLauncher`) en CommonJS con `'use strict'`. Dejar el BDD de allowlist en verde.

- [x] **Step 4 — Validación en `TerminalSession` y `TerminalHttpApi` (TDD servidor).** Extender primero las pruebas (nuevo `server/tests/terminal-routes.test.js` y ampliación de `server/tests/agent.test.js`): `POST /api/agent/start` con lanzador rechazado responde `400` `application/problem+json` con `type`, `title`, `status`, `detail`, `instance` y no abre ni modifica el PTY; comando vacío/ausente abre solo el shell; `cwd` fuera de `projectRoot` se rechaza con `400`; `403` por origen/token sin tocar el PTY; `400` por JSON inválido o límites de cuerpo; `409` en `input` sin sesión; `stop` 200/500; `GET /api/agent` exige `sameOrigin`. Implementar: `server/services/agent.ts` revalida con `TerminalLauncherPolicy` antes de abrir/inyectar y normaliza `command` ausente; `server/routes/terminal-routes.ts` valida allowlist antes de `agent.start`, responde problemas RFC 9457 con `instance` (incluidos los 5xx con causa solo en consola) y confina `cwd` al proyecto. Ajustar `server/routes/route-adapters.ts` si hace falta inyectar la política/dependencias.

- [x] **Step 5 — `SystemMetricsProvider` y estado extendido de métricas (TDD servidor).** Escribir primero `server/tests/terminal-metrics.test.js` (primera muestra `cpuPct: null` con `ramPct` calculado; segunda muestra usa delta de `os.cpus()`; fallo total `available: false` con ambos `null`; cálculo de RAM redondeado 0–100; nunca lanza). Implementar `server/services/terminal-metrics.ts` (`createSystemMetricsProvider`) e integrarlo en `GET /api/agent` dentro de un bloque aislado (un fallo devuelve muestra degradada y el estado sigue 200).

- [x] **Step 6 — `TerminalContextProvider` y estado de contexto/Gates (TDD servidor).** Escribir primero `server/tests/terminal-context.test.js` (contexto `ok` con intent/fase/etapa; `no-intent` → `Sin intent activo`; `unreadable` → `Contexto no disponible`/`Gate: error`; Gates solo `[?]` de `## Stage Progress` en orden, `[R]` excluido; `gateState` `ok`/`manual`/`unreadable`; artefacto = `.md` más reciente de la carpeta de la etapa (inception) y, en Construction, entre `<record>/construction/*/<stage>/`; si no hay `.md`, `artifactPath: null` y `artifactExists: false`; confinamiento a la raíz y solo lectura del árbol). Implementar `server/services/terminal-context.ts` (`createTerminalContextProvider`) e integrarlo en `GET /api/agent` (bloque aislado) junto con `gates` y `gateState`; `GET /api/agent/files` reutiliza la lista de archivos con `sameOrigin`. Completar la forma `AgentState` del contrato C1.

- [x] **Step 7 — Modelos puros de preferencias (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-preferences.models.spec.ts` (saneado de `space`/`projectKey` desde el campo `project` de `/api/overview`, clave `aidlc-viewer:terminal:<space>:<projectKey>`, parseo tolerante de JSON corrupto, añadir comando al historial más reciente primero con tope 20, nunca salida/archivos/secretos) y verlos fallar; implementar `src/app/terminal/terminal-view/terminal-preferences.models.ts` (funciones puras, sin Angular) y dejar el BDD de preferencias en verde.

- [x] **Step 8 — `TerminalPreferencesStore` (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-preferences.store.spec.ts` (leer/escribir último lanzador e historial bajo la clave namespaced; degradación con `localStorage` no disponible, JSON corrupto o cuota agotada; conservar último lanzador válido; estado vacío sin bloquear inicio). Implementar `src/app/terminal/terminal-view/terminal-preferences.store.ts` (servicio standalone con signals, único acceso a `localStorage`) usando los modelos del Step 7.

- [x] **Step 9 — `TerminalApiClient` (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-api-client.service.spec.ts` con `HttpTestingController` y un doble de `ViewerDataService`: `GET /api/agent`, `GET /api/agent/files`, `POST /api/agent/start|input|resize|stop`; normalización de errores base C4 (`allowlist` en 400 de start, `connection` en fallo de red/timeout, `session-start` en 501/5xx de start, `unknown` genérico) sin exponer JSON crudo; suscripción a la conexión SSE compartida (sin `EventSource` propio), re-consulta deduplicada con `auditTime(150)` y petición en vuelo; reconexión (`reconnected: true`) → una re-consulta; aviso a los 5 s cancelable. Implementar `src/app/terminal/terminal-view/terminal-api-client.service.ts` y los tipos de `AgentState`/`Problem` en `src/app/terminal/terminal-view/terminal-api.models.ts` (si procede, con su spec de adaptación).

- [x] **Step 10 — `TerminalFeedback` (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-feedback.component.spec.ts` (alerta inline `role="alert"` con icono, texto exacto y botón `Elegir lanzador`/`Reintentar`; confirmaciones `aria-live="polite"`; emisión de `retry`; sin mover foco ajeno; sin renderizar HTML crudo). Implementar `src/app/terminal/terminal-view/terminal-feedback.component.ts`.

- [x] **Step 11 — `LauncherMenu` (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/launcher-menu.component.spec.ts` (solo lanzadores permitidos; `(Último)` con check; historial accionable que inserta en xterm sin enviar, cierra menú y enfoca xterm; con sesión activa lanzadores `aria-disabled` con tooltip y `[> Iniciar]` sigue disponible; vacío `Sin comandos recientes`; carga `Cargando historial de comandos...` con `role="status"`; teclado flechas/Enter/Escape y ARIA `role="menu"`/`menuitem`/`aria-haspopup`/`aria-expanded`). Implementar `src/app/terminal/terminal-view/launcher-menu.component.ts`.

- [x] **Step 12 — `AgentTerminalHeader` base (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/agent-terminal-header.component.spec.ts` (`[> Iniciar]` con `aria-label="Iniciar sesión de terminal"`, `aria-haspopup`/`aria-expanded`; título `h2` `Terminal del agente`; primer foco; emisión de `startRequested`; base sin controles de U3). Implementar `src/app/terminal/terminal-view/agent-terminal-header.component.ts`.

- [x] **Step 13 — `TerminalXtermArea` base (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-xterm-area.component.spec.ts` (estados `idle`/`loading`/`active`/`error` con copy exacto; `<main aria-label="Salida de la terminal">`; escritura de buffer/`agent/data`; `commandSubmitted` solo con línea no vacía enviada; `retry`; no detiene el PTY al destruir; sin persistencia de salida). Implementar `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` (xterm + `FitAddon`).

- [x] **Step 14 — `TerminalWindow` base y refactor de `agent-terminal.component.ts` (TDD Angular).** Escribir primero `src/app/terminal/terminal-view/terminal-window.component.spec.ts` (máquina de estados `idle`/`loading`/`active`/`error` con `loading → idle`, `idle → loading` por start en curso, `loading → error`, `error → loading` por Reintentar o Elegir lanzador, `active → loading`, `error → idle`; `sessionActive` independiente; flujo de inicio guarda último lanzador; acción/foco por tipo de error; `role="dialog"`/`aria-modal="false"`/`aria-labelledby`; landmarks y foco inicial; controles dependientes de sesión `aria-disabled` sin `disabled` nativo). Implementar `src/app/terminal/terminal-view/terminal-window.component.ts` componiendo header, menú, feedback y xterm base, y refactorizar `src/app/terminal/terminal-view/agent-terminal.component.ts` para alojar `TerminalWindow` manteniendo el selector `app-agent-terminal` y la integración con `TerminalViewComponent`; mantener en verde `agent-terminal.component.spec.ts` (ajustándolo a la nueva descomposición).

- [x] **Step 15 — Integración, configuración de entorno y build.** Cablear/verificar en `server/routes/route-adapters.ts` y `server/routes/routes.ts` las dependencias nuevas (política, métricas, contexto); ejecutar las pruebas unitarias y de integración de la unidad, `npm run lint`, `npm run format:check:all` y los builds (`npm run build:server`, `npm run build:app`, `npm run build:css`). Sin cambios en CI.

- [x] **Step 16 — Documentación y trazabilidad.** Escribir `code-summary.md` (archivos creados/modificados, decisiones clave, resumen de cobertura, pruebas no ejecutadas con motivo, desviaciones), `source-manifest.json` con todos los paths de aplicación tocados, y `traceability.json` con la cobertura de los AC/NFR/BR de la unidad; comentarios en español solo donde el estilo existente los usa.

## Matriz historia → paso

| Historia / criterio | Pasos del plan |
|---|---|
| US1.1 (AC1.1.1–AC1.1.7) — allowlist backend, RFC 9457, pruebas, origen/token, sin secretos | Steps 2, 3, 4, 16 |
| US1.2 (AC1.2.1–AC1.2.3) — error de lanzador rechazado en la ventana | Steps 9, 10, 14 |
| US2.1 (AC2.1.1–AC2.1.5) — walking skeleton launcher → sesión → terminal | Steps 4, 11, 12, 13, 14 |
| US3.1 (AC3.1.1) — CPU/RAM en `GET /api/agent` en el mismo ciclo | Step 5 |
| US3.2 (AC3.2.1, AC3.2.5) — contexto AI-DLC y Gates en el estado | Step 6 |
| US3.3 (AC3.3.1–AC3.3.3) — resolución backend del artefacto del Gate (`artifactPath`/`artifactExists`); el botón `[Revisar artefacto]` y la apertura en el visor corresponden a `u2-header-context` | Step 6 |
| US6.1 (AC6.1.1–AC6.1.3) — último lanzador en `localStorage`, degradación, sin salida/archivos | Steps 7, 8, 11, 14 |
| US6.2 (AC6.2.1–AC6.2.4) — historial reciente con tope 20 y degradación | Steps 2, 7, 8, 11, 14 |
| NFR2.1–NFR2.6 (seguridad) | Steps 3, 4, 6, 8 |
| NFR4.x / NFR3.x (estados, errores, reintento, accesibilidad) | Steps 9, 10, 11, 12, 13, 14 |
| NFR5.x (rendimiento: un ciclo, throttle 25 ms, 5 s) | Steps 4, 5, 9 |
| NFR1.x (calidad: BDD + TDD, 80 %, lint/formato) | Steps 2–15 |

## Cobertura de pruebas prevista

- **BDD (Cucumber + Gherkin en español):** `features/terminal-launcher-allowlist.feature` y `features/terminal-preferences.feature` (Steps 2, 3, 7).
- **Unitarias de servidor (`node:test`):** `server/tests/terminal-launcher-policy.test.js` (Step 3), `server/tests/terminal-routes.test.js` + ampliación de `server/tests/agent.test.js` (Step 4), `server/tests/terminal-metrics.test.js` (Step 5), `server/tests/terminal-context.test.js` (Step 6).
- **Unitarias Angular (Jasmine/Karma):** `terminal-preferences.models.spec.ts` (Step 7), `terminal-preferences.store.spec.ts` (Step 8), `terminal-api-client.service.spec.ts` (Step 9), `terminal-feedback.component.spec.ts` (Step 10), `launcher-menu.component.spec.ts` (Step 11), `agent-terminal-header.component.spec.ts` (Step 12), `terminal-xterm-area.component.spec.ts` (Step 13), `terminal-window.component.spec.ts` (Step 14), y `agent-terminal.component.spec.ts` mantenido en verde.
- **Integración:** pruebas de la ruta HTTP `POST /api/agent/start` con PTY simulado (`PtyPort` falso) y de `GET /api/agent` componiendo sesión + métricas + contexto en un solo ciclo (Steps 4–6).
- **Piso de cobertura:** 80 % de líneas en app Angular y servidor, verificado por Build and Test sobre la suite completa (no se rebaja ningún umbral).

## Notas de implementación

- Se reutilizan los patrones existentes de CommonJS/TS del servidor, Angular standalone + signals y la conexión SSE compartida (`SharedEventStream`/`ViewerDataService`); el desarrollador puede leer los archivos concretos del repositorio para respetar sus convenciones.
- Los campos persistidos en `localStorage` (`lastLauncher`, `updatedAt`, historial con `sequence`/`command`/`createdAt`) vienen de `entities.md`/C3; no se añade esquema de base de datos ni migraciones.
