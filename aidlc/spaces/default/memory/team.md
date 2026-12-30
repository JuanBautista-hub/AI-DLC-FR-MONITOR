# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- **Changes reach main**: by pull request
- Trabajamos con GitHub Flow: cada cambio nace en una rama de feature y se integra a `main` mediante un pull request.
- `main` es la única rama de larga vida; no mantenemos `develop` ni ramas de release.
- Los commits siguen Conventional Commits en español (`feat(ui): ...`, `feat(ia): ...`, `docs(aidlc): ...`) de aquí en adelante; el historial antiguo con mensajes sin prefijo (`correcion de sse al cambiar de pestaña o menu`, `cambios`, `mejoras terminal`) no se reescribe (Q1 = A).
- Ningún PR se integra sin pasar los gates de `## Testing Posture` y el lint/formato de `## Code Style`.
- Los cambios de Construction se integran a `main` por squash-merge: un commit por Bolt, nombrado con el slug del Bolt, y los commits del Bolt permanecen en la rama de origen hasta descartar el worktree.

## Walking Skeleton

- Sí: para cada funcionalidad nueva construimos primero un walking skeleton —un slice mínimo de extremo a extremo— antes de añadir el resto de la funcionalidad (Q2 = A).
- El slice conecta las piezas reales del sistema (UI → ruta HTTP → módulo de dominio → disco) y se ejecuta de verdad; no vale un mock ni una maqueta.
- Una vez que el slice funciona de punta a punta, completamos la funcionalidad y añadimos sus pruebas.

## Testing Posture

- **Methodology**: custom
- **Ordering**: Primero escribimos los escenarios BDD (dados/cuando/entonces) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).
- **Methodology evidence**: la persona confirmó en la entrevista mantener la postura mixta ya afirmada por el equipo —escenarios BDD antes de implementar y prueba unitaria TDD por unidad (Q3 = A)—; por eso la metodología sigue siendo `custom` y no una cadencia única.
- **Cobertura**: piso de 80 % de líneas, obligatorio antes de integrar un cambio a `main` (Q3 = A); debe verificarse tanto en la app Angular como en el servidor.
- **CI**: el pipeline ejecuta como gates obligatorios `npm run lint`, `npm run format:check:all`, BDD (`npx cucumber-js`), unitarias Angular, cobertura Angular con umbral del 80 % de líneas (`ng test --code-coverage` + `npm run verify:coverage` + `karma.conf.cjs`), cobertura del servidor con umbral del 80 % (`npm run test:server:coverage`, `--test-coverage-lines=80`) y los builds de Angular y CSS. La rama de trabajo actual (`feat/visor-aprobaciones-y-actividad`) ya contiene ese workflow; `main` conserva la versión anterior (sin lint, formato ni cobertura del servidor) hasta que se integre el PR, momento en que el gate queda efectivo en `main`.
- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.
- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato; Playwright (`@playwright/test`) para la base E2E.
- **Cuatro niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`), unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas y Playwright E2E base como cuarto nivel permanente de pruebas del equipo (Q3 = A). `@playwright/test` aún no está en `package.json`; se añadirá como `devDependency` en este intent para cubrir los flujos críticos de extremo a extremo (por ejemplo, launcher permitido → sesión PTY → terminal muestra la sesión). El workflow actual no ejecuta Playwright.
- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- **Modelo actual**: solo local, en la máquina de desarrollo; se ejecuta con `npm start` y escucha en `127.0.0.1:5600` (`PORT` configurable). La persona confirmó este modelo en la entrevista (Q4 = A).
- **Build**: `npm start` dispara `prestart`, que compila Tailwind (`npm run build:css`) y la app Angular (`npm run build:app`), y luego compila el servidor (`npm run build:server`) y ejecuta `node dist/server.js`.
- **Calidad en CI, sin despliegue**: existe un único workflow, `.github/workflows/ci.yml` (Node 22), que en cada `pull_request` y en cada push a `main` ejecuta los pasos de calidad descritos en `## Testing Posture`. No hay paso de despliegue; la versión con lint, formato y coberturas vive en la rama `feat/visor-aprobaciones-y-actividad` y `main` conserva la versión anterior hasta integrar el PR.
- No hay CI/CD de despliegue, contenedores ni entornos de staging/producción, y no los introducimos por ahora (Q4 = A).
- Si más adelante se decide distribuir o alojar la herramienta, se revisará esta sección y se definirán pipeline de despliegue, entornos, smoke tests y rollback.

## Code Style

- **Objetivo y deuda**: mantenemos el baseline como objetivo —CommonJS (`require`/`module.exports`) con `'use strict'` y `strict: true`—; los archivos que hoy no lo cumplen se corrigen de forma gradual al tocarlos (Q5 = A).
- **Herramientas**: ESLint (flat config `eslint.config.js`: `no-undef`, `no-unused-vars`, `eqeqeq: smart`, `no-console: off`) + Prettier (`.prettierrc.json`: comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF) imponen las convenciones; se ejecutan antes de integrar y en CI (`npm run lint` y `npm run format:check:all`).
- **Módulos**: CommonJS (`require`/`module.exports`) con `'use strict'` en todos los archivos de `server/`; el servidor compila con `tsconfig.server.json` a `module: CommonJS`. Hoy varios `.ts` combinan también `import`/`export` de tipos (doble exportación) y `tsconfig.server.json` tiene `strict: false`: es deuda conocida que se corrige al tocar esos archivos, sin reescritura masiva.
- **Formato**: comillas simples, punto y coma al final de sentencia e indentación de 2 espacios.
- **Nombres**: `camelCase` para variables y funciones; `kebab-case`/`snake_case` para archivos y rutas; constantes de configuración centralizadas en `server/infra/config.ts`.
- **Tipos**: `tsconfig.json` con `strict: true` y `strictTemplates` para la app Angular; el servidor usa `tsconfig.server.json` con `strict: false`, con el objetivo de llegar a `strict: true` de forma gradual (Q5 = A).
- **Idioma**: comentarios, mensajes de error y textos de UI en español; identificadores y claves en inglés o semi-inglés.
- **Errores HTTP**: RFC 9457 (`application/problem+json`) para las respuestas de error de la API, con `type/title/status/detail/instance`; el cuerpo legado `{ error: string }` se normaliza a problem+json en el `send()` de `server/lib/http.ts`; `sendProblem`/`sendFailure` para problemas específicos; códigos 400/403/404/409/500.
- **UI**: Angular 20 con componentes standalone y signals es la UI principal del visor y la dirección única para el trabajo nuevo. La UI vanilla de `public/` (`public/index.html`, `public/viewer.html` con la fábrica de elementos `h(tag, attrs, ...kids)`) es legado: se mantiene funcionando, no recibe funcionalidad nueva y no se usa como patrón para cambios del visor.
- **Persistencia**: la fuente de verdad es el árbol de archivos AI-DLC; el servidor solo persiste configuración local (SQLite con respaldo JSON en `data/`).
- **Commits**: Conventional Commits en español, por ejemplo `feat(ui): ...`; el historial antiguo no se reescribe (Q1 = A).
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
- usar Angular con componentes para el frontend del visor (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:refined-mockups:763a00f6a304953f911a53a201e57c2e2f593b3028012eaa9165ebc06e93e605 -->
- usar RFC 9457 (application/problem+json) para las respuestas de error de la API (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:contract-design:474a3c706037e12a34621568e79bcba9ce7ada0e180e1b790a502b308c5c4937 -->
