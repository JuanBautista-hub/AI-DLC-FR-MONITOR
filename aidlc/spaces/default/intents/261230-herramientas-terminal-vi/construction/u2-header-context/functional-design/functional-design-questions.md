# Functional Design — Preguntas (u2-header-context)

Alcance de esta pasada: U2 `u2-header-context` (kind `ui`, complejidad M): header enriquecido (chip CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`), barra de comandos rápidos (`Approve`, `Request Changes`, `Looks correct`, `Continue`) y barra de aviso accesible (`WaitingNoticeBar`), sobre la base de `TerminalWindow`/`AgentTerminalHeader`/`TerminalFeedback` de U1.

## Q1. [Producto] ¿En qué visor debe abrirse el artefacto del Gate seleccionado al pulsar `[Revisar artefacto]`?

La especificación de interacción y las historias piden que `[Revisar artefacto]` abra el artefacto del Gate seleccionado «en el visor» usando la integración existente (`SelectedDocumentService`/Router hacia `/api/file`), pero la aplicación tiene dos formas existentes de abrir un documento en el visor: navegar a la vista de artefactos del workspace (`/workspace?path=...`, el patrón que usa Pipeline) o navegar a la vista de documento (`/document?path=...`); además `/app/terminal` tiene su propio visor de archivos de la página (panel lateral con `/api/agent/file`). Elegir una u otra cambia si la terminal sigue visible al revisar el artefacto y qué contrato se reutiliza.

- A. Navegar con Router a `/workspace?path=<artifactPath>&returnTo=/terminal` registrando la ruta en `SelectedDocumentService` (patrón de Pipeline; lee por `/api/file` y conserva el contrato del visor de artefactos). La terminal se vuelve a abrir al volver. (Recomendada)
- B. Navegar con Router a `/document?path=<artifactPath>` (vista de documento independiente con `DocumentViewerComponent`, también `/api/file`).
- C. Abrir el artefacto en el visor de archivos de la propia página `/app/terminal` (panel lateral existente, sin cambiar de página; usa `/api/agent/file` con el token local).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]:A
