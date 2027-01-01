<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T17:37:31Z — Sin preguntas nuevas en NFR Design: se aplican las decisiones ya tomadas (Q1 = A addons xterm y Q2 = A overlay de rutas en NFR Requirements; Q1 = A anchura única y Q2 = A sin verificador de accesibilidad en U2). El diseño añade el módulo puro `terminal-window-tools.models.ts` para BDD/TDD y el helper interno `terminal-pip` para el espejo de solo lectura. Se resuelven en el diseño las aclaraciones de la revisión de NFR Requirements: orden de tabulación fila 1 (`[> Iniciar]`, chip, `[-][#][PiP][x][⋮]`) antes de fila 2; `POST /api/agent/resize` como llamada preexistente de U1 al cambiar dimensiones; `AgentState.files` es `TerminalFile[]` comparando `file.path`; los temporizadores nuevos prohibidos son los de polling/auto-reintento/debounce/autoborrado (se permiten `afterNextRender`/microtarea one-shot para foco y limpieza puntual del `objectURL`).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T17:37:31Z — Como unidad `ui`, no se generan `scalability-design.md`, `reliability-design.md` ni `observability-design.md`; las degradaciones/estados/accesibilidad se documentan en `performance-design.md`, `security-design.md` y `logical-components.md`. La lista blanca de `runCommand` ignora etiquetas de comando desconocidas por defensa en profundidad (prevalece NFR2.7 sobre el fallback de etiqueta desconocida del contrato de componente, que no se usa en la práctica).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T17:37:31Z — El espejo PiP se implementa como texto de solo lectura actualizado desde el mismo `state`/`buffer`/SSE (no una segunda instancia de `Terminal`), y el overlay de rutas se recalcula solo ante cambio de buffer/scroll/tamaño/estado; se evita cualquier temporizador de debounce/autoborrado/polling.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T17:37:31Z — Verificar en Code Generation la instalación real de `@xterm/addon-search` y `@xterm/addon-serialize` (registro npm/lockfile/`npm ci`/build) y la compatibilidad de sus APIs con `@xterm/xterm ^5.5.0`; si falla la instalación, detener y reportar la brecha sin sustituir la elección. Verificar también la sincronización del overlay de rutas enfocables con el scroll/limpieza/redimensionado real de xterm en Karma.
- 2026-12-31T17:42:10Z — La revisión adversarial de NFR Design dio READY en iteración 1 con 0 Critical/0 Major y 2 Minor abiertos para el gate: (1) el contador de búsqueda debe obtener `resultCount`/`resultIndex` de `onDidChangeResults` (no del booleano de `findNext`/`findPrevious`) y reiniciar a la primera coincidencia al cambiar el término; (2) falta mención explícita de contraste/tema claro-oscuro AA para el overlay de rutas, los menús y el espejo PiP. Tenerlos en cuenta en Code Generation sin modificar los artefactos ya revisados.
