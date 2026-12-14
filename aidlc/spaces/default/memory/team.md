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
- Los commits siguen Conventional Commits en español (`feat(ui): ...`, `feat(ia): ...`, `docs(aidlc): ...`); el historial reciente del repositorio lo confirma.
- Ningún PR se integra sin pasar los gates de `## Testing Posture` y el lint/formato de `## Code Style`.
- Los cambios de Construction se integran a `main` por squash-merge: un commit por Bolt, nombrado con el slug del Bolt, y los commits del Bolt permanecen en la rama de origen hasta descartar el worktree.

## Walking Skeleton
- Sí: para cada funcionalidad nueva construimos primero un walking skeleton —un slice mínimo de extremo a extremo— antes de añadir el resto de la funcionalidad.
- El slice conecta las piezas reales del sistema (UI → ruta HTTP → módulo de dominio → disco) y se ejecuta de verdad; no vale un mock ni una maqueta.
- Una vez que el slice funciona de punta a punta, completamos la funcionalidad y añadimos sus pruebas.

## Testing Posture
- **Methodology**: custom
- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).
- **Methodology evidence**: la persona confirmó el baseline en la entrevista (Q1 = A) y la postura mixta heredada de la corrección del equipo —escenarios BDD antes de implementar y pruebas unitarias TDD por unidad—; por eso la metodología sigue siendo `custom` y no una cadencia única.
- **Cobertura**: piso de 80 % de líneas, sin cambios. La entrevista preguntó si se ajustaba o relajaba el piso (Q2 = B) y la persona respondió que se mantiene el 80 % y se corrige el CI (Q4 = A). El piso sigue siendo obligatorio antes de integrar un cambio a `main`.
- **CI**: el pipeline debe verificar la cobertura de 80 % de líneas en **Angular y en el servidor**, y ejecutar lint/formato (ESLint + Prettier) como paso obligatorio antes de integrar. El workflow actual no lo cumple —`ci.yml` no ejecuta `test:server:coverage`, no fija umbral de cobertura para la app Angular ni corre `npm run lint` ni `format:check`—, así que este intent corrige el CI para que ambos gates sean efectivos, no solo declarados.
- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.
- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato.
- **Tres niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`) y unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas.
- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment
- **Modelo actual**: solo local, en la máquina de desarrollo; se ejecuta con `npm start` y escucha en `127.0.0.1:5600` (`PORT` configurable). La persona confirmó este modelo en la entrevista (Q1 = A).
- **Build**: `npm start` dispara `prestart`, que compila Tailwind (`npm run build:css`) y la app Angular (`npm run build:app`), y luego compila el servidor (`npm run build:server`) y ejecuta `node dist/server.js`.
- **Calidad en CI, sin despliegue**: existe un único workflow, `.github/workflows/ci.yml` (Node 22), que en cada `pull_request` y en cada push a `main` ejecuta `npm ci`, BDD (`npx cucumber-js`), unitarias Angular (`ng test`), cobertura (`ng test --code-coverage`), build Angular (`npm run build:app`) y build CSS (`npm run build:css`). No hay paso de despliegue; este intent amplía el workflow con la cobertura del servidor y el lint/formato descritos en `## Testing Posture`.
- No hay CI/CD de despliegue, contenedores ni entornos de staging/producción, y no los introducimos por ahora.
- Si más adelante se decide distribuir o alojar la herramienta, se revisará esta sección y se definirán pipeline de despliegue, entornos, smoke tests y rollback.

## Code Style
- **Herramientas**: ESLint (flat config `eslint.config.js`) + Prettier (`.prettierrc.json`: comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, LF) imponen las convenciones; se ejecutan antes de integrar y, tras la corrección de este intent, también en CI.
- **Módulos**: CommonJS (`require`/`module.exports`) con `'use strict'` en todos los archivos de `server/`; el servidor compila con `tsconfig.server.json` a `module: CommonJS`.
- **Formato**: comillas simples, punto y coma al final de sentencia e indentación de 2 espacios.
- **Nombres**: `camelCase` para variables y funciones; `kebab-case`/`snake_case` para archivos y rutas; constantes de configuración centralizadas en `server/infra/config.ts`.
- **Tipos**: `tsconfig.json` con `strict: true` y `strictTemplates` para la app Angular.
- **Idioma**: comentarios, mensajes de error y textos de UI en español; identificadores y claves en inglés o semi-inglés.
- **Errores HTTP**: RFC 9457 (`application/problem+json`) para las respuestas de error de la API, con `type/title/status/detail/instance`; el cuerpo legado `{ error: string }` se normaliza a problem+json en el `send()` de `server/lib/http.ts`; códigos 400/403/404/409/500.
- **UI**: Angular 20 con componentes standalone y signals es la UI principal del visor y la dirección única para el trabajo nuevo (Q3 = A). La UI vanilla de `public/` (`public/index.html`, `public/viewer.html` con la fábrica de elementos `h(tag, attrs, ...kids)`) es legado: se mantiene funcionando, no recibe funcionalidad nueva y no se usa como patrón para cambios del visor.
- **Persistencia**: la fuente de verdad es el árbol de archivos AI-DLC; el servidor solo persiste configuración local (SQLite con respaldo JSON en `data/`).
- **Commits**: Conventional Commits en español, por ejemplo `feat(ui): ...`.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
- usar Angular con componentes para el frontend del visor (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:refined-mockups:763a00f6a304953f911a53a201e57c2e2f593b3028012eaa9165ebc06e93e605 -->
- usar RFC 9457 (application/problem+json) para las respuestas de error de la API (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:contract-design:474a3c706037e12a34621568e79bcba9ce7ada0e180e1b790a502b308c5c4937 -->
