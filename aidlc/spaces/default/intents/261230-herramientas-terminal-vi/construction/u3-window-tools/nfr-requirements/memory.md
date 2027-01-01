<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T17:28:19Z — Q1 = A: se añaden solo `@xterm/addon-search` y `@xterm/addon-serialize` como dependencias de ejecución, con proveedor propio de enlaces de rutas (sin `@xterm/addon-web-links`). Q2 = A: las rutas del proyecto se activan por teclado mediante controles enfocables superpuestos a las rutas confinadas detectadas en la salida visible, sin UI ni copy nuevos. Ambos se documentan en `tech-stack-decisions.md` (NFR6.2), `security-requirements.md` (NFR2.1, NFR2.2, NFR2.8) y `tech-stack-decisions.md` NFR3.6.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T17:28:19Z — Como unidad `ui`, no se generan `scalability-requirements.md`, `reliability-requirements.md` ni `observability-requirements.md` (no declarados por `produces_kinds`); NFR3 (accesibilidad) y NFR4 (usabilidad/estados) se documentan en `tech-stack-decisions.md`, igual que en U2, y el rendimiento/Seguridad en sus propios artefactos.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T17:28:19Z — Sin umbral numérico de rendimiento (coherente con NFR5 y U2): los criterios son estructurales (0 endpoints/polling/SSE nuevos, operaciones acotadas al buffer de xterm, `computed`/`OnPush`, sin trabajo de DOM en plantillas). La instalación de los dos addons xterm queda como riesgo de Code Generation (verificar `npm ci`/build; si el registro no está disponible, detener e informar la brecha).

## Open questions
<!-- example: 2026-05-29T10:14:28Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T17:28:19Z — Verificar en Code Generation que `@xterm/addon-search` y `@xterm/addon-serialize` se instalan y compilan con `@xterm/xterm ^5.5.0` en este entorno (registro npm accesible/lockfile reproducible) y que el overlay de rutas enfocables se posiciona/sincroniza correctamente con xterm (scroll, resize, clear, destrucción).
- 2026-12-31T17:32:16Z — La revisión adversarial de NFR Requirements dio READY en iteración 1 con 2 Major y 2 Minor abiertos para el gate: (1) `performance-requirements.md` NFR5.2/límites debe contemplar el `POST /api/agent/resize` existente de U1 al redimensionar/maximizar/minimizar con sesión activa; (2) el orden de tabulación de NFR3.1 debe alinear los controles de la fila 1 (`[-][#][PiP][x][⋮]`) antes de la fila 2 (Gate/`[Revisar artefacto]`) según `frontend-components.md` y el DOM; (3) precisar en seguridad que `AgentState.files` es `TerminalFile[]` y se compara `file.path`; (4) matizar la prohibición de temporizadores nuevos para permitir el foco diferido (`afterNextRender`/`queueMicrotask`) del retorno a `agent-terminal-toggle`. Resolver en NFR Design/Code Generation sin alterar los contratos congelados.
