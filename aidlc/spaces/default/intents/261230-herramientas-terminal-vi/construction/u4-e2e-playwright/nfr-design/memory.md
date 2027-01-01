<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2027-01-01T01:39:47Z — U4 (library) produce `security-design.md`, `logical-components.md` y `traceability.json` (sin performance-design ni scalability/reliability/observability). Diseño de ejecución: `playwright.config.ts` en raíz con `testDir: e2e`, `outputDir: dist/e2e-test-results`, reporter `list`, `channel` chrome/msedge, `actionTimeout`/`expect.timeout` = `actionTimeoutMs`; `globalSetup`/`globalTeardown` propios poseen prerequisitos/mensajes en español, build `dist/` con `npm run build:server` + `npm run build:app` (sin `build:css`/`npm start` para no reescribir `public/tailwind.css`), arranque de `node dist/server.js` con `PROJECT_ROOT`/`AIDLC_ROOT` del fixture, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1`, `PORT=E2E_PORT|5617`, y limpieza de proceso/datos; sin `E2E_BASE_URL` externo. Fixture en fase `inception` (`### Inception PHASE`, `- [?] requirements-analysis`, artefacto en `inception/requirements-analysis/requirements.md`).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2027-01-01T01:39:47Z — Se resuelven los hallazgos de NFR Requirements: se añade `AIDLC_DATA_DIR` aislado bajo `dist/e2e-data/<run>` (db.ts lo soporta) para no tocar `data/` real; se elimina `E2E_BASE_URL`/servidor externo (solo `E2E_PORT`); el build de la suite usa `build:server`+`build:app` en `dist/` y no `npm start`/`build:css`; `expect.timeout` alineado con `actionTimeoutMs`; artefactos en `dist/` ignorado sin tocar `.gitignore`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2027-01-01T01:39:47Z — `globalSetup`/`globalTeardown` propios en lugar de `webServer` de Playwright, para controlar el mensaje claro `missing-server`/`missing-browser` en español, el aislamiento de datos y la limpieza determinista.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2027-01-01T01:39:47Z — En Code Generation verificar en ejecución local real: instalación de `@playwright/test` (registro público si el privado de usuario da E401), `npm run build:server`/`build:app` y arranque de `node dist/server.js` con `AIDLC_DATA_DIR` aislado, resolución del Gate/artefacto del fixture y flujo crítico en Chrome/Edge (si no hay navegador en el entorno, registrar la brecha y probar al menos los helpers de prerequisito/mensajes).
- 2027-01-01T01:40:01Z — La revisión adversarial de NFR Design dio READY en iteración 1 con 2 Major y 2 Minor abiertos para el gate: (Major) la URL esperada de `Revisar artefacto` es `/app/workspace` (baseHref `/app/`) con query params `path`/`returnTo`/`intent`/`phase`/`stage` codificados por `artifactQueryParams`, no `/workspace?...` literal; la aserción debe validar pathname + `URLSearchParams`; (Major) `npm run lint`/`format:check:all` no cubren `e2e/**` ni `playwright.config.ts`: añadir `npx prettier --check` sobre los archivos nuevos y `npx playwright test --list` (compilación TypeScript) en la verificación; (Minor) definir `timeout` de test de Playwright frente a 30 s por defecto; (Minor) `## Current Status` del fixture debe usar el formato `- **Clave**: valor` que exige `parseState`. Tener en cuenta en Code Generation.
