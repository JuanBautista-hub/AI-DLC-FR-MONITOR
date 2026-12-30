# Evidencia — practices-discovery (herramientas-terminal-vi)

Registro de lo que inspeccioné para derivar y contrastar las prácticas del equipo, las decisiones tomadas en la entrevista y la incertidumbre que queda abierta. Esta versión integra el Step 5 (integración final) tras las respuestas de la entrevista.

**Árbol inspeccionado**: commit `ca32662d3e3812b3b622152c737465788ba30708` (HEAD de la rama `feat/visor-aprobaciones-y-actividad`), con cambios sin confirmar en el árbol de trabajo; los artefactos del CodeKB se leyeron en su versión de trabajo. Timestamp de descubrimiento: `2026-12-30T05:49:01Z`. No se ejecutaron pruebas, builds ni programas (solo lectura).

## Participantes

| Participante | Qué inspeccionó o infirió |
|---|---|
| **Lead (`aidlc-pipeline-deploy-agent`)** | Leyó la memoria del space (`org.md`, `team.md`, `project.md`, `phases/inception.md`), los artefactos del CodeKB en `aidlc/spaces/default/codekb/aidlc-viewer/`, el `developer-scan.md` de reverse-engineering, la configuración del workspace (`package.json`, `.github/workflows/ci.yml`, `eslint.config.js`, `.prettierrc.json`, `tsconfig*.json`, `karma.conf.cjs`, `cucumber.js`, `angular.json`, `scripts/check-coverage.mjs`), el historial y estado de git, y los artefactos de ideación del intent; redactó el borrador inicial y, tras la entrevista, actualizó los cuatro artefactos declarados. |
| **Colaboradores de soporte** | Ninguno. El switch de colaboradores está apagado (`directive.support_agents` vacío), así que el Step 3 no se ejecutó y no se produjeron archivos de contribución en `contributions/`. El borrador del lead, contrastado con la entrevista, es la base de las prácticas. |

## Qué se inspeccionó

### Memoria afirmada del space (baseline previo a esta promoción)

| Archivo | Qué aporta |
|---|---|
| `aidlc/spaces/default/memory/org.md` | Defaults del framework: trunk-based para worktrees de Construction (base y destino `main`, squash-merge por Bolt), postura de pruebas por defecto, estilo delegado a la configuración del repo y despliegue por defecto staging/producción (no aplica aquí). |
| `aidlc/spaces/default/memory/team.md` | Baseline afirmado del equipo: GitHub Flow con PR a `main`, walking skeleton, metodología `custom` (BDD antes + TDD por unidad), piso 80 % en Angular y servidor, ESLint+Prettier, CommonJS con `'use strict'`, Angular 20 como UI principal, UI vanilla legada, modelo local `127.0.0.1:5600`, RFC 9457 y Conventional Commits en español; correcciones de Angular y RFC 9457. |
| `aidlc/spaces/default/memory/project.md` | Restricciones duras afirmadas: 80 % de líneas en CI (Angular y servidor), ESLint+Prettier con lint y `format:check` en CI, Angular con componentes y RFC 9457; `## Forbidden` vacío. Corrección vigente: no inventar respuestas ni atribuir etiquetas [Q#] a opciones no seleccionadas. |
| `aidlc/spaces/default/memory/phases/inception.md` | Guardrails de la fase (requisitos verificables, ADRs, BDD en historias, trazabilidad). |

### CodeKB — `aidlc/spaces/default/codekb/aidlc-viewer/` (escaneo focalizado 2026-12-30)

| Artefacto | Qué se tomó |
|---|---|
| `business-overview.md` | Producto local de observabilidad AI-DLC; estado actual del terminal (allowlist solo UI, sin CPU/RAM, sin contexto AI-DLC en header, sin aviso de espera, sin addons xterm, `localStorage` solo borradores/space, sin Playwright); `SharedEventStream` corrige H1. |
| `architecture.md` | Monolito modular Express + SPA Angular 20; capas y ACL; contrato actual del PTY sin allowlist; RFC 9457 centralizado; autorización local; despliegue local sin contenedores. |
| `code-structure.md` | Layout real (`server/` por capas, `src/app/` por feature, `features/` BDD, `public/` legado, `.github/workflows/ci.yml`); patrones CommonJS/TS híbridos; modelos puros; naming kebab-case/PascalCase; `ci.yml` con lint, formato, BDD, coberturas y builds. |
| `api-documentation.md` | Endpoints `/api/agent/*` y `/api/agent/file`; `/api/agent/start` sin allowlist; `send`/`sendProblem`/`sendFailure`; SSE compartido; límites y autorización. |
| `component-inventory.md` | Seis componentes focalizados (terminal Angular, terminal del agente/lanzadores, cadena PTY/archivos, SSE compartido, catálogo CLI/errores HTTP, diálogo de confirmación); inventario histórico del resto; CI actual con `lint`, `format:check:all`, `cucumber-js`, unitarias, coberturas y builds. |
| `technology-stack.md` | Versiones: Angular 20.3, Express 5.3, TypeScript 5.9, Tailwind 4.3, Cucumber 13.3, Karma 6.4 + Jasmine 5.12, ESLint 10.16, Prettier 3.10, `node:test` (Node 22 en CI), sin Playwright ni addons xterm extra; scripts y CI detallados. |
| `dependencies.md` | Dependencias runtime/dev; paquetes nativos `node-pty` y `node:sqlite` opcional; ausencia de `@playwright/test` y addons `@xterm/addon-search`, `@xterm/addon-links` y `@xterm/addon-serialize`; grafo de dependencias del área; modelos puros sin Angular. |
| `code-quality-assessment.md` | Brechas SC-01..SC-08 frente al intent; fortalezas y debilidades; suites de prueba y cobertura (33 tests de servidor, 23 features BDD, specs Angular); ESLint/Prettier y `karma.conf.cjs` con `lines: 80`; deuda (archivos grandes, mezcla ESM/CJS, `strict: false`, README desactualizado, `workflowOpen`); controles de seguridad. |
| `reverse-engineering-timestamp.md` | Fecha 2026-12-30T05:31:20Z y commit `ca32662d3e3812b3b622152c737465788ba30708`; modalidad focused scan estático, sin ejecutar pruebas ni builds; base anterior STALE. |

### Developer scan handoff

`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/reverse-engineering/developer-scan.md`: hallazgos intent-relevant: `/api/agent/start` no valida allowlist (pasa `body` directo a `agent.start`; `command` libre inyectado a los 400 ms); `command-catalog.ts` es allowlist de runners `/aidlc` no conectada al PTY; faltan chip CPU/RAM, contexto AI-DLC con Gate y "Revisar artefacto", aviso de espera, búsqueda/enlaces/exportación xterm e historial/último launcher; sin Playwright; `SharedEventStream` ya comparte una conexión por propietario/space; riesgos: el rechazo de allowlist debe emitir RFC 9457; no se ejecutaron pruebas/builds.

### Configuración del workspace (lectura)

| Fuente | Evidencia encontrada |
|---|---|
| `package.json` | Scripts: `build:css`, `build:server`, `build:app`, `prestart`/`start`, `test:server`, `test:server:coverage` (`--test-coverage-lines=80`), `test` (Karma), `test:bdd` (Cucumber), `lint`, `format:check` (lista explícita), `format:check:all` (globs), `verify:coverage`. Dependencias: Angular `^20.3.0`, Express `^5.3.0`, TypeScript `~5.9.3`, `@xterm/xterm ^5.5.0` + `@xterm/addon-fit ^0.10.0`, `node-pty ^1.1.0`, `mermaid ^12.4.1`; dev: ESLint `^10.16.0`, Prettier `^3.10.2`, Cucumber, Karma/Jasmine; sin Playwright. `engines.node >= 18`. |
| `.github/workflows/ci.yml` (árbol de trabajo / rama `feat/visor-aprobaciones-y-actividad`) | Workflow único `CI` en `pull_request` y push a `main`; Node 22; pasos: `npm ci`, `npm run lint`, `npm run format:check:all`, `npx cucumber-js`, `ng test`, `ng test --code-coverage`, `npm run verify:coverage`, `npm run test:server:coverage`, `npm run build:app`, `npm run build:css`. Sin despliegue. |
| `.github/workflows/ci.yml` en `main` (`68e2252`) | Versión anterior: `npm ci`, BDD, `ng test`, `ng test --code-coverage`, `build:app`, `build:css`; sin lint, sin `format:check`, sin `verify:coverage` ni `test:server:coverage`. |
| Git (`git branch -a`, `git log`, `git status`) | Ramas locales/remotas: `main` y `feat/visor-aprobaciones-y-actividad`; HEAD en la rama de feature, 23 commits por delante de `main`; `origin/main` = `main` = `68e2252`; `origin/feat/...` = HEAD = `ca32662`; historial lineal reciente, con commits que siguen Conventional Commits (`feat(viewer): ...`, `feat(ui): ...`, `docs(aidlc): ...`) y otros sin prefijo (`correcion de sse al cambiar de pestaña o menu`, `Correcion workspace`, `cambios`, `mejoras terminal`, `Rediseño worflow`). Árbol de trabajo con modificados (CodeKB, `public/tailwind.css`, `src/styles.css`, `confirmation-dialog.component.ts`, `agent-terminal.component.ts` y su spec) y nuevos sin seguimiento (`quick-commands.*`, `terminal-launchers.*`). |
| `eslint.config.js` | Flat config para `server/**/*.js`, `cucumber.js`, `server/**/*.ts`, `server.ts` y `src/**/*.ts`; reglas `no-undef` (off en `src/**/*.ts`), `no-unused-vars`, `eqeqeq: smart`, `no-console: off`. |
| `.prettierrc.json` | `singleQuote: true`, `semi: true`, `tabWidth: 2`, `printWidth: 120`, `trailingComma: all`, `endOfLine: lf`. |
| `tsconfig.json` | `strict: true`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `strictTemplates: true`, target ES2022, `module: preserve`. |
| `tsconfig.server.json` | `module: CommonJS`, `moduleResolution: Node`, `strict: false`, `outDir: dist`, incluye `server.ts` y `server/**/*.ts`. |
| `karma.conf.cjs` | Jasmine + ChromeHeadless + `karma-coverage`; `coverageReporter.check.global.lines: 80`; salida en `coverage/aidlc-viewer-app`. |
| `cucumber.js` | `features/steps/**/*.ts` cargados con `requireModule: ['tsx/cjs']`, formato `progress`. |
| `angular.json` | Proyecto `aidlc-viewer-app`, `baseHref: /app/`, build `@angular/build:application`, test `@angular/build:karma` con `karmaConfig: karma.conf.cjs` y `codeCoverage: false` por defecto. |
| `scripts/check-coverage.mjs` | Lee `coverage/**/lcov.info`, calcula `LH/LF` y falla si el porcentaje Angular es < 80 %. |

### Artefactos de ideación del intent

| Fuente | Qué aporta |
|---|---|
| `ideation/intent-capture/intent-statement.md` | Mejoras aprobadas para `/app/terminal`; métricas de éxito (pruebas unitarias, E2E base, build/lint en verde, piso 80 % de líneas); fuera de la primera versión: multi-sesión PTY, migración completa de `public/` a Angular, despliegue/CI/contenedores nuevos. |
| `ideation/feasibility/feasibility-questions.md` | Respuestas humanas: se permite tocar `/api/agent/start` y añadir pruebas con rechazo RFC 9457 (Q1=A); se pueden añadir `devDependencies` para Playwright y addons xterm (Q2=A); sin requisitos regulatorios (Q3=A); sin plazo/presupuesto formal (Q4=A); una sola persona full-stack (Q5=A); sin bloqueos (Q6=A); solo local Windows con Node >= 18 y degradación de APIs (Q7=A); sin AWS ni servicios cloud (Q8=A). |
| `ideation/feasibility/constraint-register.md` | C-01..C-10: C-05 piso 80 % Angular+servidor, lint/formato y BDD/TDD; C-06 sin migración completa de `public/`, sin despliegue/CI/contenedores nuevos ni AWS/cloud; C-03 local Windows con Node >= 18. |
| `ideation/scope-definition/scope-document.md` | SC-01..SC-08, MoSCoW y walking skeleton confirmado (Q4, Q6, Q7): launcher permitido → `/api/agent/start` valida allowlist → abre PTY → terminal muestra sesión → último launcher en `localStorage`; secuenciación risk-first con la allowlist primero. |
| `ideation/approval-handoff/decision-log.md` | D-01..D-17; D-04 éxito con piso 80 %; D-05 fuera de alcance; D-08 `devDependencies` permitidas; D-10/D-11 walking skeleton y secuenciación; D-17 GO a Inception con gates de calidad. |

## Prácticas inferidas

| Práctica | Inferencia | Fuente |
|---|---|---|
| Rama de integración y flujo | `main` como rama de integración, GitHub Flow con rama de feature y PR; squash-merge por Bolt en Construction; única rama de larga vida. La rama de trabajo actual está pendiente de PR. | `team.md`, `org.md`, `git branch/log`, Q1 = A |
| Commits | Conventional Commits en español de aquí en adelante; el historial antiguo sin prefijo no se reescribe. | `team.md`, `git log`, Q1 = A |
| Walking skeleton | Obligatorio antes de completar cada funcionalidad; slice ejecutable real, sin mocks. El scope de este intent confirma uno concreto. | `team.md`, `scope-document.md`, Q2 = A |
| Metodología de pruebas | `custom`: escenarios BDD (dados/cuando/entonces) antes de implementar + prueba unitaria TDD por unidad. | `team.md`, `features/`, Q3 = A |
| Cobertura | Piso de 80 % de líneas en Angular y servidor, verificado en CI antes de integrar. | `project.md#Mandated`, `team.md`, `package.json`, `karma.conf.cjs`, `scripts/check-coverage.mjs`, `ci.yml`, Q3 = A |
| Lint y formato | ESLint (flat config) + Prettier obligatorios antes de integrar y en CI (`lint`, `format:check:all`). | `project.md#Mandated`, `team.md`, `eslint.config.js`, `.prettierrc.json`, `ci.yml`, Q3 = A |
| Herramientas de prueba | `node:test` (servidor), Karma+Jasmine (Angular), Cucumber+Gherkin en español con `tsx/cjs` (BDD), Playwright (`@playwright/test`) para la base E2E a añadir en este intent. | `package.json`, `technology-stack.md`, `cucumber.js`, `karma.conf.cjs`, Q3 = A, feasibility Q2 |
| Niveles de prueba | Cuatro niveles permanentes: BDD de comportamiento, unitarias Angular, unitarias de servidor con cobertura y Playwright E2E base. | `team.md`, `package.json`, `features/`, Q3 = A |
| Despliegue | Solo local en `127.0.0.1:5600` (`PORT` configurable) con `npm start`; CI de calidad sin paso de despliegue; sin contenedores ni staging/producción. | `team.md`, `ci.yml`, `business-overview.md`, `architecture.md`, `technology-stack.md`, Q4 = A |
| Estilo de código | Objetivo: CommonJS con `'use strict'` y `strict: true`; el código híbrido y `strict: false` se corrige de forma gradual al tocar esos archivos. Comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF; `camelCase`, kebab/snake en archivos; comentarios/UI en español; identificadores en inglés/semi-inglés; Angular `strict` + `strictTemplates`. | `.prettierrc.json`, `eslint.config.js`, `tsconfig.json`, `tsconfig.server.json`, `code-structure.md`, `code-quality-assessment.md`, Q5 = A |
| Módulos del servidor | Compilación CommonJS; `'use strict'` y `require`/`module.exports`, con mezcla de `import`/`export` de tipos y doble exportación en varios `.ts` como deuda conocida. | `code-structure.md`, `code-quality-assessment.md`, `tsconfig.server.json`, Q5 = A |
| Errores HTTP | RFC 9457 (`application/problem+json`) con normalización del legado `{ error }` en `server/lib/http.ts`; `sendProblem`/`sendFailure`; códigos 400/403/404/409/500. | `team.md`, `project.md#Mandated`, `api-documentation.md`, `architecture.md`, Q5 = A |
| UI | Angular 20 standalone con signals es la UI principal y dirección única para trabajo nuevo; UI vanilla de `public/` es legado sin funcionalidad nueva. | `team.md`, `business-overview.md`, `component-inventory.md`, `code-quality-assessment.md` |
| Persistencia | Árbol de archivos AI-DLC como fuente de verdad; configuración local en `data/` (SQLite o JSON). | `team.md`, `business-overview.md`, `architecture.md` |
| Reglas duras | Solo las 4 reglas consolidadas de `project.md#Mandated`; `project.md#Forbidden` vacío y `discovered-rules.md#Forbidden` en `None.`. | `project.md`, Q6 = A |

## Discrepancias entre el baseline y la evidencia

1. **CI: baseline desactualizado frente al árbol de trabajo.** `team.md` afirma que `ci.yml` no ejecuta `test:server:coverage`, no fija umbral de cobertura Angular y no corre `lint`/`format:check`, y que este intent debe corregirlo. En la rama `feat/visor-aprobaciones-y-actividad` el workflow ya ejecuta `npm run lint`, `npm run format:check:all`, cobertura Angular con umbral 80 % (`karma.conf.cjs` + `verify:coverage`) y `test:server:coverage` (umbral 80 %). En `main` (`68e2252`) sigue la versión anterior del workflow, sin esos pasos, porque la rama está 23 commits por delante y pendiente de PR. **Resuelto en la entrevista (Q3 = A, Q4 = A):** se mantienen los gates y se documenta que quedan efectivos en `main` al integrar el PR.
2. **Historial de commits.** `team.md` dice que "el historial reciente del repositorio lo confirma" para Conventional Commits en español; los commits recientes de la rama actual mezclan mensajes convencionales con otros sin prefijo (`correcion de sse al cambiar de pestaña o menu`, `Correcion workspace`, `cambios`, `mejoras terminal`, `Rediseño worflow`). **Resuelto en la entrevista (Q1 = A):** la convención aplica de aquí en adelante y el historial antiguo no se reescribe.
3. **Módulos y tipos del servidor.** `team.md` dice "CommonJS (`require`/`module.exports`) con `'use strict'` en todos los archivos de `server/`"; la evidencia muestra `.ts` híbridos con `import`/`export` + `require`/`module.exports` (doble exportación) y `tsconfig.server.json` con `strict: false`. **Resuelto en la entrevista (Q5 = A):** el baseline se mantiene como objetivo y la corrección es gradual al tocar esos archivos.
4. **Estado de ramas y flujo.** La práctica afirmada es GitHub Flow con PR a `main` y squash-merge por Bolt; el estado actual tiene una rama de feature (`feat/visor-aprobaciones-y-actividad`) con 23 commits lineales por delante de `main` (varios de intents previos) y cambios sin confirmar en el árbol de trabajo. `main` no ha recibido todavía esos commits; no hay forma de verificar en el repo local si los PR se usaron antes, aunque el remoto `origin` y la rama de feature son coherentes con el flujo. **Resuelto en la entrevista (Q1 = A):** se confirma `main` como rama de integración y los cambios por PR.
5. **Walking skeleton.** Sin discrepancia: el baseline exige walking skeleton y el `scope-document.md` de este intent lo confirma (SC-02); **confirmado en Q2 = A**.
6. **Despliegue.** Sin discrepancia: la evidencia confirma modelo solo local, sin pipeline de despliegue, contenedores ni entornos; el scope excluye despliegue/CI/contenedores nuevos; **confirmado en Q4 = A**.
7. **Cobertura medida.** El escaneo focalizado (`developer-scan.md` y CodeKB) es estático y no ejecutó pruebas ni builds; las cifras reales de cobertura de este commit no se midieron. El umbral configurado es 80 % de líneas (Angular en `karma.conf.cjs`/`scripts/check-coverage.mjs`; servidor con `--test-coverage-lines=80`). **Sigue abierto** como incertidumbre de medición.

## Decisiones de la entrevista

| Pregunta | Respuesta seleccionada | Efecto en los artefactos |
|---|---|---|
| Q1. Way of Working | A — mantener `main` como rama de integración, cambios por PR (GitHub Flow) y Conventional Commits en español de aquí en adelante (el historial antiguo no se reescribe). | `team-practices.md` → `## Way of Working` con `Integration branch: main` y `Changes reach main: by pull request`; commits convencionales como regla hacia adelante. |
| Q2. Walking Skeleton | A — mantener: primero un slice mínimo de extremo a extremo (UI → ruta HTTP → módulo de dominio → disco) y luego el resto y sus pruebas. | `team-practices.md` → `## Walking Skeleton` confirmado. |
| Q3. Testing Posture | A — mantener BDD/TDD (`Methodology: custom`; escenarios BDD dados/cuando/entonces antes de implementar y prueba unitaria TDD por unidad), piso de 80 % de líneas en Angular y servidor verificado en CI, ESLint + Prettier; añadir Playwright E2E base como cuarto nivel permanente. | `team-practices.md` → `## Testing Posture` con `Methodology: custom`, `Ordering`, cobertura/CI/herramientas y cuatro niveles de prueba. |
| Q4. Deployment | A — mantener solo local en la máquina de desarrollo con `npm start` (127.0.0.1:5600, `PORT` configurable); sin despliegue, contenedores, staging ni producción; CI solo de calidad. | `team-practices.md` → `## Deployment` confirmado. |
| Q5. Code Style | A — mantener el baseline como objetivo (CommonJS con `'use strict'` y `strict: true`), corrigiendo de forma gradual al tocar esos archivos; ESLint + Prettier, comillas simples, punto y coma, 2 espacios, textos en español, errores HTTP RFC 9457. | `team-practices.md` → `## Code Style` con objetivo/deuda y formato; se mantienen las reglas `ALWAYS` de ESLint+Prettier y RFC 9457. |
| Q6. Discovered rules | A — mantener solo las cuatro reglas `ALWAYS` existentes y `Forbidden: None.`; las exclusiones de alcance de este intent quedan en `scope-document.md`, no se promueven a reglas duras. | `discovered-rules.md` sin reglas nuevas: 4 `ALWAYS` y `## Forbidden` con `None.`. |

**Confirmación del resumen**: la persona respondió `Looks correct` en `practices-discovery-questions.md`.

## Incertidumbre no resuelta

1. **CI en `main`**: el workflow de la rama de trabajo (`feat/visor-aprobaciones-y-actividad`) ya contiene lint, `format:check:all`, cobertura Angular 80 % y cobertura de servidor 80 %, pero `main` (`68e2252`) conserva el workflow anterior; el gate solo queda efectivo en `main` cuando se integre el PR. No se verificó en este turno si el PR está abierto ni el resultado real de CI (escaneo estático, sin ejecutar el pipeline).
2. **Cobertura real medida**: el escaneo focalizado fue estático; no se ejecutaron pruebas ni builds en este turno. Los umbrales están configurados (80 % de líneas en `karma.conf.cjs`/`scripts/check-coverage.mjs` y `--test-coverage-lines=80` en servidor), pero la cobertura efectiva del commit no se midió.
3. **Playwright**: `@playwright/test` no está todavía en `package.json`; se añadirá como `devDependency` en este intent (permitido por feasibility Q2). El workflow actual no ejecuta Playwright; cómo y cuándo se ejecuta la base E2E en CI no se decidió en la entrevista.
4. **Historial antiguo no convencional**: los commits antiguos sin prefijo (`correcion de sse al cambiar de pestaña o menu`, `Correccion workspace`, `cambios`, `mejoras terminal`, `Rediseño worflow`) permanecen en el historial; la regla aplica de aquí en adelante y no se reescribe el historial.
5. **Deuda de módulos/tipos del servidor**: los `.ts` híbridos (`import`/`export` + `require`/`module.exports`) y `tsconfig.server.json` con `strict: false` siguen presentes; la corrección es gradual al tocar esos archivos, sin reescritura masiva, y puede quedar deuda residual al cerrar el intent.
6. **Estado del árbol de trabajo**: el árbol tiene cambios sin confirmar (CodeKB modificado, `terminal-view`/`confirmation-dialog`/`styles.css`/`tailwind.css` modificados y `quick-commands`/`terminal-launchers` nuevos) y la rama está 23 commits por delante de `main`; este turno no modificó código ni el árbol de trabajo, y el PR sigue pendiente.
7. **Alcance no promovido**: las exclusiones de alcance del intent (sin multi-sesión PTY, sin migración completa de `public/`, sin nuevos despliegues/CI/contenedores, sin AWS/cloud) permanecen en `scope-document.md` y no en `discovered-rules.md`, por decisión Q6 = A.
