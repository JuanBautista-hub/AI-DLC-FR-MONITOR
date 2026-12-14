# NFR Design — Preguntas (u1-workspace-skeleton)

> Basadas en `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`. Unit de UI.

## D1. Estrategia de rendimiento

- A. **Cachear árbol de tokens por contenido + índice derivado en una pasada; lazy render de Previa (recomendado)**.
- B. Re-parsear en cada cambio de vista.
- C. Virtualizar el documento.

[Answer]:A

## D2. Enfoque de seguridad

- A. **Defensa en profundidad: DOMPurify con allowlist estricta, sin `bypassSecurityTrustHtml`, `/raw` con CSP sandbox sin scripts (recomendado)**.
- B. Confiar solo en `marked`.
- C. Permitir HTML crudo.

[Answer]:A

## D3. Límites de componentes lógicos (dominios de fallo)

- A. **Componentes cliente aislados (WorkspaceView, ContentView, OutlinePanel, MarkdownRenderService, ArtifactAnalyzerService); un fallo de render se aísla en ContentView y no rompe el índice (recomendado)**.
- B. Un único componente monolítico.
- C. Servicios globales mutables compartidos.

[Answer]:A

## D4. Observabilidad (UI)

- A. **Estados UI (`empty/loading/preview/raw/partial/error`) + registro de errores en cliente (consola) sin datos sensibles; sin cambios de servidor en U1 (recomendado)**.
- B. Enviar errores a un backend nuevo.
- C. Sin observabilidad.

[Answer]:A

## Consolidated Summary Confirmation

- **Rendimiento**: cachear árbol de tokens por contenido + índice en una pasada; Previa lazy.
- **Seguridad**: DOMPurify allowlist estricta, sin `bypassSecurityTrustHtml`; `/raw` con CSP sandbox sin scripts.
- **Componentes/fallos**: componentes cliente aislados; fallo de render aislado en ContentView.
- **Observabilidad**: estados UI + log de errores en cliente; sin backend nuevo en U1.

[Answer]: Looks correct
