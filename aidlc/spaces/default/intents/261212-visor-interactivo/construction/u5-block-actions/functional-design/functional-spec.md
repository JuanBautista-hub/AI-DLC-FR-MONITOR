# Diseño funcional — U5: acciones por bloque

## Alcance y fuentes

`unit-of-work.md` y `unit-of-work-story-map.md` asignan a U5 la superficie de acciones contextual de `components.md`. Los flujos proceden de `stories.md` y `requirements.md` (FR2.3, FR3.1, FR3.3, FR3.4 y FR4.4). Se reutilizan C1, C4 y C5 de `contract-summary.md`: U3 conserva guardado y borradores, U2 valida invariantes, U6 conecta el asistente y U7 integra las acciones en el panel derecho.

## Flujos

1. **Seleccionar bloque.** La Previa y el panel resuelven los encabezados con el mismo cálculo: desde la línea del encabezado hasta antes del siguiente encabezado de nivel igual o superior, o hasta el final. La Previa usa la sección más interna que contiene la línea inicial del bloque; antes del primer encabezado usa solo el rango del bloque renderizado. El contexto contiene Markdown fuente y su revisión. Se limpia al cambiar la ruta o revisión, aun si el rango numérico sigue siendo válido, o al cerrar la vista. Se valida de nuevo antes de cada acción.
2. **Editar — AC2.3.1, AC2.3.2, AC3.1.1.** Para un Markdown editable, abrir el editor dual U3. Si el borrador coincide con la fuente, usar la línea seleccionada. Si difiere, abrir sin salto y avisar: los títulos, incluso cuando son únicos, pueden haberse reutilizado para otra sección. Abrir el editor no modifica el borrador ni `baseMtime` y no llama a C1; solo Guardar solicita una escritura. Para artefactos protegidos, ocultar Editar y mantener las acciones de consulta. La editabilidad proviene del documento cargado; el servidor sigue aplicando C1.
3. **Preguntar IA / Resumir — AC3.1.1.** Emitir una intención con `ask` o `summarize`, la ruta y una instantánea del Markdown seleccionado. El anfitrión Angular conecta esta salida al consumidor U6 cuando esté integrado; U5 no importa ni inyecta componentes ni servicios de U6. U6 abre el asistente y usa C4. Sin consumidor conectado, los controles informan que la integración no está disponible y no anuncian un envío.
4. **Verificar Invariantes — AC3.3.1, AC3.3.2.** Consumir `ArtifactAnalyzerService.analyze(markdown, contentRevision).invariants` (U2). Filtrar por `line` absoluta dentro del rango inclusivo. Usar `valid` para el estado y `reason` para el motivo de cada marca inválida, sin duplicar el parser. Si no hay marcas, mostrar un estado vacío explícito. No requiere IA.
5. **Insertar plantilla — AC3.4.1.** Dentro del editor abierto por la acción contextual se ofrecen `Interpretations`, `Deviations`, `Tradeoffs` y `Open questions`. Insertar el texto en la posición del cursor, sin reemplazar el resto del borrador, y mantener la edición en memoria hasta que se guarde explícitamente. Las plantillas solo están disponibles mientras el documento sea editable; no constituyen una quinta acción por bloque.
6. **Reuso desde el panel derecho — AC4.4.1.** U5 ofrece las mismas cuatro acciones para una selección de sección suministrada por el anfitrión. U7 es responsable de seleccionar la sección desde su panel, saltar a su encabezado y aplicar los filtros existentes; no duplica el menú ni la autorización de edición.

## Manejo de estados

Sin selección, no se ofrece el menú contextual. Una selección válida de solo lectura mantiene las tres consultas. C1 puede rechazar un guardado si cambia el permiso o la versión; el editor U3 conserva el borrador y presenta su estado de error o conflicto. Cambiar de documento descarta el resultado contextual visible, no el borrador en sesión.

## Assumptions & Open Questions

None.
