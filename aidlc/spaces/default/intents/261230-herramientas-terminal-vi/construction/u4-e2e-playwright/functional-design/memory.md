<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2027-01-01T01:14:43Z — Sin preguntas nuevas: la configuración de Playwright (navegador, puerto y datos de prueba) estaba delegada al diseño en requirements/stories. Decisiones fijadas: navegador del sistema Chrome/Edge vía canal Playwright (`chrome` por defecto, `msedge` con `E2E_BROWSER_CHANNEL`, sin descargar navegadores); servidor local propio de la suite en puerto dedicado (127.0.0.1:5617, `E2E_PORT`/`E2E_BASE_URL`) arrancado con `PROJECT_ROOT`/`AIDLC_ROOT` apuntando a un fixture sintético versionado con intent activo, Gate pendiente y artefacto existente; lanzador determinista `Otro (solo terminal)`; flujo crítico con `Approve` + `Revisar artefacto`; `@playwright/test` solo devDependency, script local `test:e2e`, CI intacto.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2027-01-01T01:14:43Z — U4 es kind `library`: se generan `entities.md`, `rules.md`, `functional-spec.md` y `traceability.json` (sin `frontend-components.md`, que no aplica/está fuera de `produces`). El fixture y el servidor de la suite se diseñan como datos/pruebas locales aislados, sin tocar `src/`, `server/` ni `.github/workflows/ci.yml`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2027-01-01T01:14:43Z — Se prefiere un fixture sintético estático + servidor propio en puerto dedicado frente a depender del intent real/árbol `aidlc/` del operador (determinismo y seguridad), y `Otro (solo terminal)` frente a `opencode`/`claude`/`kiro-cli` (no exige CLIs externos y sigue pasando por allowlist/PTY reales).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2027-01-01T01:14:43Z — Verificar en NFR/Code Generation que el servidor local arranca correctamente con `PROJECT_ROOT`/`AIDLC_ROOT`/`PORT` apuntando al fixture y que el flujo real (xterm + Gate/aviso + Approve + Revisar artefacto) es determinista en el navegador del sistema; documentar prerequisitos y causa clara si faltan Chrome/Edge o servidor.
- 2027-01-01T01:17:14Z — La revisión adversarial de Functional Design dio READY en iteración 1 con 2 Major y 4 Minor abiertos para el gate: (Major 1) el ejemplo de `artifactPath` de `E2EFixtureProject` no coincidía con `resolveArtifact` de `server/services/terminal-context.ts` (falta directorio de unidad en `construction` y no se menciona el encabezado `### <Phase> PHASE` que exige la resolución; el fixture así dejaría `[Revisar artefacto]` deshabilitado); (Major 2) contradicción BR1.1/BR2.2 sobre reutilizar un servidor ya presente en el puerto dedicado y `E2E_BASE_URL` «servidor externo» frente a fallar con `missing-server` y no tocar el árbol real; (Minor) transición duplicada/contradictoria en el diagrama de estados; mecanismo de arranque (`webServer` vs helper) sin dueño del mensaje en español y `AIDLC_NO_WATCH=1` sin nombrar; `test-results/` no ignorado en `.gitignore`; `actionTimeoutMs` no cubre `expect.timeout`. Tener en cuenta en NFR/Code Generation sin editar los artefactos revisados.
