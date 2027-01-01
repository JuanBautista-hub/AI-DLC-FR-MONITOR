<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-31T17:14:05Z — U3 es una unidad `ui` sin `entities.md`/`rules.md`: `functional-spec.md` es autocontenida (flujos, máquinas de estado, copy exacto) y `traceability.json` cubre los 27 AC con destino `functional-spec.md`/`frontend-components.md`. Q1 = A confirmada por la persona en el archivo de preguntas: el PiP muestra una vista espejo en vivo y en solo lectura de la salida de la terminal, sin mover el xterm interactivo.
- 2026-12-31T17:14:05Z — La apertura de rutas de proyecto (`pathOpen`) reutiliza el patrón del visor de U2 (`SelectedDocumentService.select` + Router a `/workspace` con `returnTo=/terminal`) y usa `AgentState.files` de U1 como comprobación de existencia/accesibilidad para distinguir la ruta existente de la inexistente sin endpoints nuevos.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-31T17:14:05Z — No se añadieron preguntas de detalle de implementación (p. ej. elección de addon de búsqueda): son decisiones de NFR Requirements/Code Generation; la única pregunta de esta etapa fue la de producto sobre el contenido del PiP. `confirmationOrigin` se documenta como estado interno de `TerminalWindow` fuera de `TerminalUiState` para no alterar el contrato C5.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-31T17:14:05Z — Se especificó la búsqueda literal sin distinguir mayúsculas/minúsculas y con `searchStateChange` de contador 1-based para que los modelos puros y el BDD sean deterministas sin navegador; el cómo (addon de xterm o API de buffer) queda para etapas posteriores.
- 2026-12-31T17:14:05Z — El menú de ventana sigue C5 (`inputs: [sessionActive, disabledReason]`, `outputs: [search, export, copy, clear, stop]`) y añade `open` de `interaction-spec.md`; para `Escape` se documenta `close` como adición compatible o captura en `TerminalWindow`, de modo que el contrato observable (cierre + foco a `[⋮]`) sea único. Se indica eliminar los contenedores `aria-hidden` de los slots de U2 al insertar los controles reales de U3.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-31T17:14:05Z — Decidir en NFR Requirements/Code Generation la tecnología de búsqueda/resaltado en xterm (¿`@xterm/addon-search` como dependencia de ejecución o implementación con la API de buffer?) y el mecanismo de enlaces de rutas, manteniendo el comportamiento funcional especificado y las restricciones de dependencias del proyecto.
- 2026-12-31T17:14:05Z — Confirmar en Code Generation la ampliación aditiva de `ConfirmationDialogComponent` (`cancelLabel`, `errorMessage`, foco en confirmar) sin romper sus usos existentes en `TerminalViewComponent`.
- 2026-12-31T17:21:43Z — La revisión adversarial de Functional Design dio READY en iteración 1 con 1 Major abierto (los enlaces de ruta deben ser enfocables por teclado y activarse con Enter/Espacio, pero xterm.js solo ofrece activación por puntero; falta definir la afordancia accesible: orden de tabulación y foco visible) y 8 Minor abiertos para el gate (texto visible `PiP` en el botón; mecanismo/copy del anuncio de restauración; decisión única para Escape de WindowMenu fuera de C5; copy de éxito/fallo de Más comandos; comprobación de `AgentState.files` como cadenas; campos aditivos de C5 no reflejados en contract-summary; renderizado/fuente y cierre del espejo PiP; estados PiP sin transición inicial en el diagrama). Se registraron en la revisión para que la persona los pondere en el gate; abordar la afordancia de teclado de rutas en NFR Requirements/Code Generation sin alterar el comportamiento funcional.
