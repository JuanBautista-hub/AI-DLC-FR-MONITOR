# Logical Components — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `components.md`.

## Componentes y responsabilidades NFR

| Componente | Responsabilidad de diseño | Límite / fallo |
|-----------|----------------------------|----------------|
| `WorkspaceViewComponent` (U1, extendido) | Posee `contentRevision`, `FilterSelection` y el resultado `ArtifactAnalysis`; propaga los mismos datos al panel y a la vista central. | Al cambiar el documento, reemplaza análisis y líneas de filtro antes de renderizar el nuevo contenido. |
| `ArtifactAnalyzerService` (U1, extendido por U2) | Analizador puro, de una pasada, por líneas: conserva encabezados de U1 y deriva marcas, tareas, línea/rango y motivos de validación. | No realiza IO; el contenido malformado genera resultados inválidos, no errores de backend ni caída del workspace. |
| `MarkdownRenderService` / renderer seguro existente (U1) | `renderBlocks(text)` recorre líneas una vez y devuelve `RenderedBlock { html, startLine, endLine, kind }`. `render(text)` conserva su contrato concatenando los fragmentos producidos por el mismo recorrido. | Rangos calculados desde índices de línea antes de sanitizar; sin AST/package y sin parsear HTML generado. |
| `OutlinePanelComponent` (U1, extendido por U2) | Presenta contador, filtros independientes y estado vacío accesible. | Estado efímero; cada filtro produce un `Set<number>` de líneas iniciales; ambos activos intersectan los conjuntos. |
| `ContentViewComponent` (U1, extendido por U2) | En Vista Previa monta cada fragmento sanitizado en un wrapper Angular y aplica `is-highlighted` si `startLine <= selectedLine <= endLine`. Raw queda literal. | Bloques: heading/HR una línea; párrafo continuo, fenced code, blockquote, tabla o lista completa son un bloque. El resaltado aplica al bloque entero que cubre una línea seleccionada. Metadata trusted por la app, no por el Markdown. |

## Aplicación de requisitos transversales

| NFR | Decisión de diseño |
|-----|--------------------|
| NFR3.1 | Los toggles nativos viven en el landmark `nav`, el documento en `main`; `aria-pressed`, `aria-live` y foco visible se conservan. El tema usa tokens existentes, con pares de texto definidos en `observability-requirements.md`. |
| NFR4.2 | Escribir escenarios BDD para contador, filtros, combinación/estado vacío, inválidos y accesibilidad antes de implementar; después pruebas unitarias TDD del analizador/delimitador, fragmentos y rangos del renderer, mapeo/highlight y cambio de revisión. Lint/Prettier y piso global 80% se ejecutan en CI U8. |
| NFR5.1 | Se mantiene app local Angular 20 + Tailwind 4; sin servicio ni dependencia externa nuevos. |
| NFR6.1–NFR6.2 | El analizador devuelve entradas inválidas sin abortar y `WorkspaceViewComponent` reemplaza resultados/filtros al cambiar revisión. |
| NFR6.3–NFR6.4 | El motivo/línea invalidada y el mensaje de conjunto vacío se exponen como estado textual accesible, con estado de botones anunciado. |

## Flujo de datos

```mermaid
flowchart LR
  Source[Markdown cargado por U1] --> Revision[WorkspaceView: contentRevision]
  Revision --> Analyzer[ArtifactAnalyzerService]
  Revision --> Renderer[Renderer seguro y mapa de bloques]
  Analyzer --> Analysis[ArtifactAnalysis]
  Analysis --> Panel[OutlinePanel: conteo y filtros]
  Panel --> Lines[Conjunto de líneas seleccionadas]
  Lines --> View[ContentView: wrappers resaltados]
  Renderer --> View
```

Fallback textual: U1 entrega texto; `WorkspaceViewComponent` identifica la revisión y lo distribuye al analizador y al renderer seguro. El analizador entrega marcas/tareas/secciones al panel; el panel calcula líneas, y la vista resalta wrappers creados por la aplicación a partir de rangos del renderer.

## Decisión de alineación arquitectónica

El catálogo de componentes de Inception describió `MarkdownRenderService` con AST. El código real entregado por U1 reutiliza `renderMarkdown`, un renderer seguro basado en recorrido de líneas y sin dependencia AST. Para este Unit se conserva ese comportamiento probado y se amplía para exportar rangos de fuente. No se cambia la selección de tecnología ni se incorpora una dependencia solo para satisfacer una forma de implementación no requerida por AC.

## Blast radius

- Extiende los componentes de U1 `ArtifactAnalyzerService`, `OutlinePanelComponent`, `WorkspaceViewComponent` y `ContentViewComponent`; no altera contratos HTTP ni servidor.
- Orden custom de pruebas: definir escenarios BDD Given/When/Then primero; después TDD unitario para parser/delimitación, render con rangos, highlight y cambio de revisión. Mantener índice/Raw/Previa de U1, cubrir estructuras multilínea/anidadas y el estado vacío, y conservar el piso CI global 80% en Angular/servidor.
- Si el renderer no puede proporcionar correspondencia segura de líneas, falla cerrado (sin highlight incorrecto), mantiene el texto y comunica la indisponibilidad del filtro; nunca acepta atributos aportados por Markdown.
