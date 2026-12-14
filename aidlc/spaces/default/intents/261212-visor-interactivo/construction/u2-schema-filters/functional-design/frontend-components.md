# Frontend Components — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Extiende `OutlinePanelComponent` y `ArtifactAnalyzerService` existentes de U1; no crea un nuevo componente contenedor.

## Jerarquía y montaje

```text
WorkspaceViewComponent (U1)
├─ OutlinePanelComponent (extensión U2: total de invariantes + filtros)
└─ ContentViewComponent (U1, extensión U2: resaltado de coincidencias en Previa)
   └─ ArtifactAnalyzerService (U1, extensión U2: tareas, invariantes y validación)
```

## Contratos de componentes

| Componente | Entradas | Estado efímero | Salidas |
|------------|----------|----------------|---------|
| `ArtifactAnalyzerService` | contenido Markdown + `contentRevision` | ninguno | `ArtifactAnalysis`: secciones U1, invariantes y tareas; validación local derivada de las marcas |
| `OutlinePanelComponent` | `sections`, `invariantCount`, `pendingTasksCount`, `taskFilterActive`, `invariantFilterActive`, `hasFilterMatches` | controles de filtro enlazados a los booleanos de vista | `togglePendingTasks`, `toggleInvariants` |
| `WorkspaceViewComponent` | contenido y path cargados por U1 | `FilterSelection`, `contentRevision` decimal creciente, conjuntos de líneas por categoría, intersección final y estado vacío | transmite análisis al panel y conjunto de líneas a `ContentViewComponent` |
| `ContentViewComponent` | contenido, `kind`, `path` (U1); líneas seleccionadas (U2) | conserva modo Previa/Raw de U1 | renderiza resaltado en Previa sin cambiar Raw ni el texto fuente |

## Correspondencia línea fuente → Vista Previa

- `MarkdownRenderService` mantiene `render(markdown): string` y añade `renderBlocks(markdown): RenderedBlock[]`, con `{ html, startLine, endLine, kind }` para cada bloque superior. El HTML legacy se obtiene concatenando esos mismos fragmentos; no hay AST/dependencia nueva ni parseo de HTML generado.
- `ContentViewComponent` monta cada fragmento sanitizado dentro de un wrapper de interfaz creado por Angular y aplica resaltado si el rango del wrapper contiene una línea seleccionada. Los elementos y su metadata trusted los crea la aplicación; el Markdown solo aporta contenido sanitizado.
- Bloques: heading/HR ocupan una línea; párrafo, fenced code, cita, tabla o lista abarcan todas las líneas fuente consumidas por el renderer. Una marca multilínea usa su línea de apertura; se resalta el bloque completo que contiene esa línea. Una lista es una sola unidad de resaltado para conservar su nesting.
- Tareas e invariantes candidatas se filtran por su línea inicial. Una candidata multilínea usa su `line` inicial; `endLine` solo delimita el diagnóstico.
- El filtro AND intersecta primero conjuntos de líneas fuente. Si no hay línea común, el resultado queda vacío y se comunica en el panel.

## Revisión de contenido e identidad

- `WorkspaceViewComponent` inicia `contentRevision` en `1` y la incrementa únicamente cuando el texto recibido cambia respecto del contenido analizado. Cambiar de artefacto también genera revisión nueva aunque el texto coincida.
- IDs de `Invariant` derivan de `<contentRevision>:<line>:<ordinalGlobal>`; se reemplazan con el análisis al cambiar revisión y no tienen estabilidad contractual entre recargas/sesiones.
- La detección de candidata se comparte para contador, filtro y validación: cada apertura `<!-- INVARIANT` fuera de una cerca de código crea una entrada; el siguiente cierre `-->` anterior a otra apertura la delimita, de lo contrario se consume hasta la siguiente apertura o EOF.

## Interacción y accesibilidad

- Los controles son botones nativos con nombres accesibles, `aria-pressed`, foco visible y operación por teclado.
- El contador se anuncia con su etiqueta y valor; el estado sin coincidencias es visible y accesible.
- El resaltado no depende solo del color y no desplaza ni filtra el texto fuente.
- Al desactivar ambos filtros, desaparece el resaltado y se restaura la vista normal.
- La navegación y filtros permanecen dentro del landmark `nav` del índice; el contenido se mantiene en el landmark `main`. Texto y controles respetan contraste mínimo 4.5:1 (NFR3), verificado en Build and Test con el chequeo de accesibilidad de la UI.

## Límites

- U2 amplía los modelos transitorios `Invariant` y `TaskItem` ya atribuidos a `ArtifactAnalyzerService` en `components.md`; no altera ownership ni persistencia.
- U5 consumirá la validación local de invariantes; no se crea aquí la acción contextual por bloque.
- U3, al editar, deberá volver a alimentar el análisis con el contenido visible del documento.
