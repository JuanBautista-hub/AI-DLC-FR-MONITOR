# Code Quality Assessment — aidlc-viewer

## 1. Valoración rápida (good/fair/poor)

| Dimensión | Valoración | Evidencia |
|---|---|---|
| Claridad de nombres | **good** | Nombres descriptivos (`deriveLive`, `reconcileLive`, `resolveSafe`, `sameOrigin`, `listApprovalHistory`, `adaptIntentDetail`); archivos kebab-case; constantes centralizadas en `infra/config.ts`. |
| Tamaño de funciones | **fair** | Servicios grandes pero cohesionados (`aidlc.ts` 428 líneas, `approval-history.ts` 425, `ai-providers.ts` 447, `agent.ts` 349, `document-viewer.component.ts` 601). Hay funciones largas con muchas ramas; el render Markdown está junto en un módulo. |
| Manejo de errores | **good/fair** | Fronteras de I/O bien tratadas (`readText`/`readBuffer` tolerantes, `sendFailure` no filtra el mensaje interno, conflicto 409 por `mtime`, abortos y timeout en IA). Puntos mixtos: conviven RFC 9457 y el contrato legado `{ error }`; varias ramas usan `catch {}` silencioso. |
| Presencia de pruebas | **good** | Tres suites: `node:test` (servidor), Karma/Jasmine (Angular) y Cucumber (BDD en español). Cobertura de servidor con piso de 80 % de líneas. |
| Duplicación | **fair** | Render Markdown duplicado (Angular vs `public/`), catálogos de extensiones repetidos (`config.textExt`, `AI_TEXT_EXT`, `TEXT_EXTS`, `TEXT_EXTS` de agent) y lógica de estados de vista repetida por feature. |
| Código muerto | **fair** | `IntentDetailComponent` sin uso; `getProjectInfo` con ramas para un proyecto que no es este; `mermaid` instalado pero sin uso en Angular. |

## 2. Pruebas

### 2.1 Servidor — `node:test`

- Directorio: `server/tests/` (25 archivos `.test.js`, p. ej. `app.test.js`, `aidlc.test.js`, `store.test.js`, `store-sync.test.js`, `approvals*.test.js`, `approval-history.test.js`, `activity*.test.js`, `project.test.js`, `files-save.test.js`, `fs-utils.test.js`, `http.test.js`, `mcp.test.js`, `ai.test.js`, `ai-stream.test.js`, `agent.test.js`, `watcher.test.js`, `workspace-routes.test.js`, `domain-routes.test.js`, `routes*.test.js`, `raw.test.js`, `service-ports.test.js`).
- Scripts:
  - `test:server`: `npm run build:server && node --test "server/**/*.test.js"`.
  - `test:server:coverage`: `node --require tsx/cjs --require ./server/tests/coverage-redirect.cjs --experimental-test-coverage --test-coverage-include="server/**/*.ts" --test-coverage-lines=80 --test "server/**/*.test.js"`.
- Cobertura: piso **80 % de líneas** impuesto por el propio script (`--test-coverage-lines=80`). `coverage-redirect.cjs` redirige la salida de cobertura.

### 2.2 Angular — Karma + Jasmine

- Archivos `*.spec.ts` junto a cada servicio/componente/modelo en `src/app/**`.
- Configuración en `angular.json` (`@angular/build:karma`, `ChromeHeadless`, `codeCoverage: false` por defecto; la cobertura se activa explícitamente con `--code-coverage`).
- Scripts: `test`, `test:intents`, `test:pipeline-document`, `test:approvals` (filtran por `--include`).

### 2.3 BDD — Cucumber + Gherkin (español)

- `features/*.feature` (7): `intents`, `intents-entry`, `pipeline`, `approvals`, `activity`, `migration`, `workspace-tools`.
- `features/steps/*.ts` (7) con `@cucumber/cucumber`; `cucumber.js` carga `features/steps/**/*.ts` con `requireModule: ['tsx/cjs']`.
- Los escenarios cubren el estado reconciliado, los estados de vista (`success/empty/partial/error`), el render Markdown escapado, duraciones del pipeline, paginación del historial, decisiones de puerta y errores RFC 9457.
- `features/steps/migration.steps.ts` valida contratos del servidor: guardado con copia, conflicto 409, MCP (host/JSON-RPC) y validación de IA como problem+json.

### 2.4 Cobertura y CI

- Piso explícito de **80 % de líneas** verificado en el pipeline (script `test:server:coverage` y `ng test --code-coverage`).
- `.github/workflows/ci.yml` (Node 22): `npm ci` → `cucumber-js` → `ng test` → `ng test --code-coverage` → `build:app` → `build:css`. Falla el job si algo falla.

## 3. Lint y formato

- **ESLint 10** flat config en `eslint.config.js` (parser `@typescript-eslint/parser`; reglas `no-undef`, `no-unused-vars`, `eqeqeq smart`; `no-console` permitido). Script `lint`: `eslint server cucumber.js server.ts`.
- **Prettier 3** en `.prettierrc.json`: comillas simples, `;`, 2 espacios, 120 columnas, `trailingComma: all`, `endOfLine: lf`. Scripts `format:check`, `format`, `format:check:all`, `format:all`; `.prettierignore` excluye `node_modules`, `dist`, `coverage`, `.angular`, `aidlc`, `.aidlc`, `public`, `*.feature`, `package-lock.json`.
- Existe una lista explícita de archivos en `format:check` (no es un glob completo), lo que deja fuera de la comprobación por defecto a parte del árbol; `format:check:all` cubre `src/app/**/*.ts`, `server/**/*.{js,ts}` y `features/steps/**/*.ts`.

## 4. Documentación

- `README.md` breve en español con requisitos, uso, funciones y estructura.
- Comentarios de intención abundantes en `server/` (por qué, no solo qué) y en los modelos de UI (contratos C1–C4, NFRs, US/AC).
- Cabeceras de archivo que declaran responsabilidad; los `.feature` documentan comportamiento esperado.
- No hay JSDoc sistemático ni `docs/` de API; la documentación viva son los propios comentarios y el CodeKB.

## 5. Despliegue y operación

- **Modelo local**: `npm start` compila Tailwind y Angular (`prestart`), compila el servidor (`build:server`) y ejecuta `node dist/server.js`; escucha en `127.0.0.1:5600`.
- Sin contenedores, staging ni producción. No hay pasos de despliegue en el CI; el CI solo valida calidad y builds.
- Operación de bajo riesgo: la fuente de verdad es el árbol AI-DLC; el servidor es de solo lectura salvo la edición explícita de `.md` (con copia de seguridad) y la configuración local en `data/`.

## 6. Deuda técnica priorizable

1. **Doble render Markdown** (Angular ↔ legado) y ausencia de mermaid en Angular. Consolidar en un renderer compartido y añadir mermaid.
2. **Contrato de error** inconsistente en apariencia: aunque `send()` normaliza `{error}` a problem+json, conviven tipos `about:blank` y nombrados; conviene unificar tipos y documentarlos.
3. **Mezcla ESM/CJS** y `strict: false` en el servidor: riesgo de errores de tipos no detectados; alinear con `strict` progresivamente.
4. **`project.ts` desalineado** con este repositorio (asume `frontend/`, migraciones, `docker-compose.yml`); sus métricas de arquitectura no son fiables aquí.
5. **Código muerto**: `IntentDetailComponent`; `mermaid` instalado sin uso Angular; ramas de `getProjectInfo` inalcanzables en este repo.
6. **Funciones extensas** en servicios de dominio (aidlc, approval-history, ai-providers, document-viewer); extraer subfunciones puras y probarlas aisladas.
7. **Lista de `format:check` explícita** y no exhaustiva; usar `format:check:all` en CI.
8. **Seguridad**: lecturas de workspace (`/api/intent`, `/api/stage`, `/api/ls`, `/api/file` GET, `/api/project`) no exigen `sameOrigin`; solo escrituras y `/api/fs`/`/api/root` lo hacen. Es aceptable para local, pero conviene uniformar si se amplía el perímetro.

## 7. Conclusión

Base sólida para un visor local: arquitectura modular clara, buena cobertura de pruebas (tres niveles), seguridad pensada para el perímetro local y manejo cuidadoso de rutas y conflictos de escritura. La deuda principal está en la duplicación del render, la mezcla de módulos/estrictos y la convivencia de dos UIs. Para el intent `visor-interactivo`, el visor de documento y la ACL existentes son un buen punto de partida; faltan las capacidades de esquema, diff, acciones contextuales y contexto de IA por sección.
