# Evidencia — practices-discovery (visor-interactivo)

Registro de lo que se inspeccionó para derivar las prácticas, qué se infirió de cada
fuente y cómo se resolvieron las incertidumbres con la persona en la entrevista final.
La evidencia describe el árbol de trabajo en el commit
`38488185709b8c18c24b320511ba23562d02c01e`; varios artefactos del CodeKB tenían
modificaciones sin confirmar en ese momento y se leyeron en su versión de trabajo.

## Qué se inspeccionó

### Memoria afirmada del space (baseline)

| Archivo | Qué aporta |
|---|---|
| `aidlc/spaces/default/memory/org.md` | Defaults del framework: trunk-based para worktrees de Construction (base y destino `main`, squash-merge por Bolt), postura de pruebas por defecto, estilo delegado a la configuración del repo. |
| `aidlc/spaces/default/memory/team.md` | Prácticas afirmadas del equipo: GitHub Flow con PR a `main`, walking skeleton obligatorio, metodología `custom` (BDD antes + TDD por unidad), 80 % de líneas en CI, ESLint+Prettier, CommonJS con `'use strict'`, UI vanilla con `h()`, y dos correcciones: Angular con componentes y RFC 9457. |
| `aidlc/spaces/default/memory/project.md` | Dos mandatos afirmados el 2026-12-04: 80 % de cobertura de líneas verificado en CI antes de integrar y ESLint+Prettier antes de integrar. |

### CodeKB — `aidlc/spaces/default/codekb/aidlc-viewer/`

| Artefacto | Qué se tomó |
|---|---|
| `code-structure.md` | Organización real del repo: servidor TypeScript en `server/` con capas (routes → adapters → services → infra/lib), app Angular 20 en `src/app/` separada en modelos puros, servicios de datos/estado y componentes; UI legada en `public/`; BDD en `features/`; tres niveles de prueba (`node:test`, Karma/Jasmine, Cucumber). También documenta `'use strict'` y la doble exportación ESM/CJS. |
| `technology-stack.md` | Versiones y roles: Angular 20.3, Express 5.3, TypeScript 5.9, Tailwind 4.3, Cucumber 13, Karma 6 + Jasmine 5, ESLint 10, Prettier 3; runtime Node `>=18` y CI con Node 22; host `127.0.0.1:5600`; despliegue local sin contenedores; CI de calidad sin despliegue. |
| `dependencies.md` | Dependencias externas e internas; confirma que los modelos puros no dependen de Angular y que los step definitions BDD importan módulos del servidor (prueban contratos reales, no mocks). |
| `code-quality-assessment.md` | Tres suites de prueba con piso de 80 % de líneas en `test:server:coverage`; CI ejecuta BDD, unitarias, cobertura y builds; ESLint flat config con reglas `no-undef`, `no-unused-vars`, `eqeqeq smart`; `.prettierrc.json` con comillas simples, `;`, 2 espacios, 120 columnas; deuda conocida (render Markdown duplicado, mezcla ESM/CJS, `strict: false` en servidor, lista de `format:check` no exhaustiva). |
| `architecture.md` | Monolito modular con puertos y adaptadores; app Angular como UI principal servida por el mismo Express; UI legada vanilla; RFC 9457 en las rutas reconciliadas con ramas legadas usando `{ error }`; seguridad por perímetro local. |
| `business-overview.md` | Producto local de observabilidad del workspace AI-DLC; usuario único en su máquina; límites actuales del visor de documento (sin esquema, diff, acciones por bloque ni IA contextual). |

### Configuración de git y CI en la raíz

| Archivo | Qué se encontró |
|---|---|
| `.github/workflows/ci.yml` | Workflow `CI` en `pull_request` y push a `main`; Node 22; pasos: `npm ci` → `npx cucumber-js` → `ng test` → `ng test --code-coverage` → `npm run build:app` → `npm run build:css`. No ejecuta `test:server:coverage`, `lint` ni `format:check`, no fija umbral de cobertura de Angular y no tiene paso de despliegue. |
| `package.json` | Scripts reales por nivel: `test:bdd` (cucumber), `test` (Karma/Jasmine), `test:server` y `test:server:coverage` (`node --test`, piso `--test-coverage-lines=80`), `lint` (eslint sobre `server`, `cucumber.js`, `server.ts`), `format:check`/`format:check:all`, `build:css`, `build:app`, `build:server`, `prestart`, `start`. |
| `tsconfig.json` | `strict: true`, `strictTemplates`, target ES2022, `module: preserve` (app Angular). |
| `tsconfig.server.json` | `module: CommonJS`, `strict: false`, salida `dist`, incluye `server/**/*.ts`. |
| `.prettierrc.json` | `singleQuote`, `semi`, `tabWidth: 2`, `printWidth: 120`, `trailingComma: all`, `endOfLine: lf`. |
| `eslint.config.js` | Flat config con secciones para `server/**/*.js` y `server/**/*.ts`; reglas `no-undef`, `no-unused-vars`, `eqeqeq smart`, `no-console: off`. |
| `.gitignore` | Ignora `node_modules/`, `dist`, `data/`, `backups/`, estados locales del visor y los archivos machine-local de AI-DLC; no ignora el árbol `aidlc/` versionable. |
| `git log` | Commits en Conventional Commits en español (`feat(ui):`, `feat(viewer):`, `docs(aidlc):`, `chore(aidlc):`), con una excepción histórica (`cb5ec3d general`). |

## Decisiones de la entrevista

| Pregunta | Respuesta | Decisión adoptada |
|---|---|---|
| Q1 — ¿se confirman las cinco prácticas del baseline (dominio, walking skeleton, testing, deployment, code style)? | A | Se confirman las cinco sin cambios: GitHub Flow con PR a `main`, walking skeleton end-to-end primero, BDD antes + TDD por unidad con piso de 80 % de líneas, despliegue solo local con CI de calidad sin despliegue, y ESLint+Prettier + RFC 9457 + Angular con componentes. |
| Q2 — el CI no hace cumplir el piso de 80 % en Angular ni corre lint/formato, ¿qué hacemos? | B (ajustar o relajar el piso) | La respuesta se concreta con Q4: no se relaja el piso; se corrige el CI. |
| Q4 — ¿cómo exactamente? | A | Se mantiene el piso de 80 % de líneas y se corrige el CI para que lo verifique en **Angular y servidor** y ejecute lint/formato. |
| Q3 — ¿Angular con componentes es la dirección del frontend del visor y la UI vanilla (`public/`) es legado? | A | Angular 20 con componentes standalone es la UI principal y la única dirección para el trabajo nuevo del visor; la UI vanilla de `public/` es legado y no se usa como patrón. |

## Hallazgos de CI y brechas corregidas

| Brecha detectada | Evidencia | Corrección acordada |
|---|---|---|
| El piso de 80 % no se verifica en la app Angular: `angular.json` deja `codeCoverage: false` sin umbrales y `ci.yml` ejecuta `ng test --code-coverage` sin umbral. | `ci.yml`, `angular.json`, `package.json` | Añadir verificación de cobertura con umbral del 80 % de líneas para Angular. |
| El piso de 80 % del servidor no se ejecuta en CI: el umbral vive en `test:server:coverage` (`--test-coverage-lines=80`), script que el workflow no invoca. | `ci.yml`, `package.json` | Añadir `test:server:coverage` al workflow. |
| Lint y formato no son un paso de CI: `ci.yml` no ejecuta `npm run lint` ni `format:check`. | `ci.yml` | Añadir `npm run lint` y `npm run format:check` (o `format:check:all`) al workflow. |
| `format:check` usa una lista explícita de archivos en lugar de un glob. | `package.json` | Usar la variante exhaustiva (`format:check:all`) en CI para que la cobertura de formato sea real. |
| Tensión Angular frente a vanilla en la UI: `team.md` mandaba Angular mientras `## Code Style` describía la UI vanilla. | `team.md`, `architecture.md`, `public/` | Q3 = A resuelve la tensión: Angular es la UI principal del visor y `public/` es legado congelado para trabajo nuevo. |

## Prácticas inferidas

| Práctica | Inferencia | Fuente |
|---|---|---|
| Rama de integración y flujo | `main` como única rama de larga vida; GitHub Flow con PR; squash-merge por Bolt en Construction. | team.md + org.md + historial |
| Walking skeleton | Obligatorio antes de completar cada funcionalidad; slice ejecutable, sin mocks. | team.md |
| Metodología | `custom`: escenarios BDD antes de implementar y TDD por unidad. | team.md + Q1 |
| Cobertura | Piso de 80 % de líneas, en Angular y servidor, verificado en CI antes de integrar. | project.md + team.md + Q4 = A |
| Lint y formato | ESLint + Prettier obligatorios antes de integrar y como paso de CI. | project.md + Q4 = A |
| Herramientas de prueba | `node:test` (servidor), Karma+Jasmine (Angular), Cucumber+Gherkin en español (BDD), ESLint+Prettier (calidad). | package.json + CodeKB |
| Despliegue | Solo local con `npm start` en `127.0.0.1:5600`; CI de calidad sin despliegue. | team.md + ci.yml + Q1 |
| Estilo de código | CommonJS con `'use strict'` en `server/` (52 archivos lo declaran), comillas simples, `;`, 2 espacios, camelCase, kebab/snake en archivos, español en UI y comentarios. | CodeKB + grep en `server/` + `.prettierrc.json` |
| Contrato de error | RFC 9457 / `application/problem+json`, normalizando el legado `{ error }` en `send()`. | team.md Corrections + architecture.md + `server/lib/http.ts` |
| UI | Angular 20 con componentes standalone como UI principal; UI vanilla de `public/` como legado. | team.md + CodeKB + Q3 = A |
| Convención de commits | Conventional Commits en español. | team.md + `git log` |

## Incertidumbres abiertas (no bloquean la afinación)

1. **Alcance de la migración de errores a RFC 9457.** `send()` normaliza `{ error }` a problem+json, pero quedan ramas y tipos legados (`about:blank` y tipos nombrados sin documentar). La regla queda afirmada; la migración total se trata como deuda del intent, no como práctica pendiente.
2. **Redacción de la regla de módulos.** El baseline dice "CommonJS con `'use strict'`", que se cumple, pero `server/` ya es TypeScript compilado a CommonJS con doble exportación ESM/CJS y `strict: false` en `tsconfig.server.json`; el riesgo de `strict: false` en servidor queda registrado como deuda.
3. **Excepción del historial de commits.** `cb5ec3d general` no sigue Conventional Commits; se trata como excepción histórica, no como práctica vigente.
4. **Estado de trabajo del CodeKB.** Varios artefactos de `codekb/aidlc-viewer/` tenían cambios sin confirmar al inspeccionarlos; la evidencia refleja esa versión de trabajo, no necesariamente la confirmada en `main`.
