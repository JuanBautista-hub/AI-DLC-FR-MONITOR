<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2027-01-01T01:47:20Z — U4 (library) produce solo `cicd-pipeline.md` y `traceability.json` (sin `infrastructure-specification.md` ni `monitoring-design.md` por kind `library`). No hay infraestructura nueva: `.github/workflows/ci.yml` intacto sin pasos de Playwright; `@playwright/test` solo devDependency + script local `test:e2e`; suite local `e2e/` + `playwright.config.ts` fuera del bundle; servidor/fichero aislados con `PROJECT_ROOT`/`AIDLC_ROOT` del fixture, `AIDLC_DATA_DIR=dist/e2e-data/<run>`, `AIDLC_NO_WATCH=1`, build `npm run build:server`+`build:app` y `node dist/server.js`; artefactos en `dist/e2e-test-results`/reporter `list`; sin tocar `data/`, árbol `aidlc/` real, `.gitignore` ni CI.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2027-01-01T01:47:20Z — Se documentan en `cicd-pipeline.md` las precisiones de la revisión de NFR Design: la URL real de `Revisar artefacto` es `/app/workspace` (baseHref `/app/`) con query params `path`, `returnTo`, `intent`, `phase`, `stage` codificados (validar con `URL`/`URLSearchParams`); verificación local adicional de la suite con `npx prettier --check` sobre `e2e/**`/`playwright.config.ts` y `npx playwright test --list`; `timeout` de test de Playwright definido para el flujo completo; `## Current Status` del fixture con formato `- **Clave**: valor`. No se modifica el workflow de CI para incluir Playwright.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2027-01-01T01:47:20Z — Se mantiene Playwright fuera de CI (gates actuales intactos) y se documenta una verificación local de la propia suite (Prettier/`--list`/ejecución real) sin cambiar scripts de CI ni archivos previos.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2027-01-01T01:47:20Z — En Code Generation verificar ejecución local real de la suite (navegador Chrome/Edge disponible y arranque del servidor aislado con el fixture); si no hay navegador en el entorno, registrar la brecha y validar al menos compilación/`--list` y helpers de prerequisito/mensajes.
- 2027-01-01T01:48:09Z — La revisión adversarial de Infrastructure Design dio READY en iteración 1 con 3 Minor abiertos para el gate: (1) `@playwright/test@1.66.1` declara `engines.node >=20` frente a "Node >= 18" del requisito local (CI usa Node 22; documentar/verificar Node real o considerar versión compatible); (2) `playwright test --list` no hace typechecking de `e2e/`/`playwright.config.ts` y no hay tsconfig que los cubra (añadir comprobación TypeScript local, p. ej. `tsc --noEmit` con tsconfig de e2e, sin tocar los tsconfig existentes); (3) el objetivo de NFR2.3 en `traceability.json` atribuye a `cicd-pipeline.md` afirmaciones de alcance runtime/auth/allowlist que están en `security-design.md` (mejorar la redacción si se toca en Code Generation; no editar artefacto revisado).
