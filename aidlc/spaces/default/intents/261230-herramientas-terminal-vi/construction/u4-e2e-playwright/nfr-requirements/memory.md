<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2027-01-01T01:31:22Z — U4 (library) produce solo `security-requirements.md`, `tech-stack-decisions.md` y `traceability.json` (no performance-requirements ni scalability/reliability/observability por kind `library`). Sin preguntas nuevas: se mantienen las decisiones de Functional Design (Chrome/Edge del sistema sin descargas; servidor propio de la suite en puerto dedicado con fixture sintético; sin `E2E_BASE_URL` externo; `@playwright/test` solo devDependency; CI intacto). NFR5 se marca N/A (suite local no-runtime sin SLA de rendimiento).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2027-01-01T01:31:22Z — Se corrigen en el diseño los hallazgos de la revisión de Functional Design: el fixture usa `## Stage Progress` + `### Inception PHASE` + `- [?] requirements-analysis` con artefacto en `inception/requirements-analysis/requirements.md` (compatible con `parseState`/`resolveArtifact` de `server/services/terminal-context.ts`) y no se admite modo de servidor externo/reutilizado (`E2E_BASE_URL` eliminado; solo `E2E_PORT`); artefactos de prueba bajo `dist/e2e-test-results` o reporter `list` sin tocar `.gitignore`; `expect.timeout` alineado con `actionTimeoutMs`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2027-01-01T01:31:22Z — Un helper/global setup propio de la suite es dueño de la comprobación de prerequisitos y del arranque/parada del servidor para garantizar mensajes en español (BR1.1/BR1.2), frente a confiar solo en el mensaje genérico de `webServer`.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2027-01-01T01:31:22Z — En Code Generation verificar la instalación de `@playwright/test` como devDependency con el registro disponible (puede requerir `--registry=https://registry.npmjs.org/` si el registro privado de usuario da E401), que `npm ci`/build/pruebas existentes siguen en verde y que el fixture resuelve el Gate/artefacto real; no afirmar ejecución E2E si no hay Chrome/Edge en el entorno, registrar la brecha.
- 2027-01-01T01:31:37Z — La revisión adversarial de NFR Requirements dio READY en iteración 1 con 1 Major y 3 Minor abiertos para el gate: (Major) NFR6.3 omite `AIDLC_DATA_DIR` y el servidor de la suite usaría el almacén real `data/` del operador (GET /api/workspaces escribe el registro del fixture en data/viewer.db/viewer.json), rompiendo NFR2.2/NFR2.4; (Minor) `playwright test --list` no es comprobación completa de tipos; `E2E_BASE_URL` retirada en la decisión pero no reconciliada con F1/entities; arranque ambiguo `npm start` (que reescribe `public/tailwind.css` versionado vía prestart) frente a `node dist/server.js`. Resolver en NFR Design/Code Generation (usar directorio de datos temporal/aislado del fixture y servidor construido sin reescribir archivos versionados).
