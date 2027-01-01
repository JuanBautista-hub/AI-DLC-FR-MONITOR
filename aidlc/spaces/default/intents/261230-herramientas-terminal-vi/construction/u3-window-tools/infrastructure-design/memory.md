<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T17:47:10Z — Sin preguntas nuevas en Infrastructure Design: U3 es UI sobre la app local existente (Node/Express 127.0.0.1:5600 + SPA Angular /app/ + visor /workspace) sin infraestructura, contenedores, cloud, IaC ni servicios gestionados nuevos. La única huella de dependencias es `@xterm/addon-search` y `@xterm/addon-serialize` en `package.json`/`package-lock.json` (Q1 = A), instalados por el `npm ci` existente de CI/local y empaquetados localmente (sin CDN); `cicd-pipeline.md`, `infrastructure-specification.md` y `monitoring-design.md` documentan el pipeline de calidad existente sin cambios y el rollback por revert de commit/PR y `npm ci`.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T17:47:10Z — No se añaden pasos, secretos ni configuración al workflow `.github/workflows/ci.yml`; la instalación de los dos addons ocurre en el paso `npm ci` existente. La ventana Document PiP y las APIs de descarga/portapapeles se documentan como recursos locales del navegador (no servicios del proyecto) en `infrastructure-specification.md`.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T17:47:10Z — Se descartan endpoints backend para búsqueda/exportación, CDN para addons, almacenamiento/telemetría nuevos, contenedores/cloud y monitorización externa; se mantiene la observabilidad mínima local centrada en los estados visibles/accesibles de la ventana y el panel operativo `/app/terminal`.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T17:47:10Z — Code Generation debe verificar `npm ci` y `npm run build:app` con los dos addons en local/CI; si el registro npm no está disponible o el lockfile no se puede actualizar, detener y reportar la brecha sin cambiar de librería.
- 2026-12-31T17:52:24Z — La revisión adversarial de Infrastructure Design dio READY en iteración 1 con 3 Minor abiertos para el gate: literal inconsistente `Gate: no detectado` vs `Gate no detectado` en `monitoring-design.md` (el copy exacto es `Gate no detectado`); la fila «Contratos y seguridad» atribuye a ESLint reglas de `HttpClient`/`fetch`/`innerHTML` que `eslint.config.js` no define (son revisión/pruebas, no lint); y la fila «BDD antes de implementar + TDD» cita la etapa de servidor 10 para una unidad que no toca `server/`. Tener en cuenta en Code Generation sin editar los artefactos revisados.
