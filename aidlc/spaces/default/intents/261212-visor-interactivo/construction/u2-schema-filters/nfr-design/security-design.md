# Security Design — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: `security-requirements.md`, `functional-spec.md`, `rules.md`, `contract-summary.md`.

## Tratamiento de contenido no confiable

- Conservar el renderer existente de U1: escapa el texto de entrada antes de aplicar el subconjunto de Markdown soportado y solo emite las etiquetas de presentación generadas por código. `ContentViewComponent` mantiene el sanitizado Angular de `[innerHTML]`; nunca usa bypass del sanitizer. No insertar directamente texto, comentarios, atributos o contenido del usuario como HTML.
- El escaneo de invariantes y tareas produce modelos de datos. `text`, `reason`, contadores y líneas se enlazan como texto, no mediante construcción de etiquetas.
- El renderer amplía el recorrido del texto original para devolver fragmentos HTML seguros junto a `startLine`/`endLine`/`kind`; `renderMarkdown(text): string` conserva su salida concatenando esos fragmentos. `ContentViewComponent` monta cada fragmento en un wrapper creado por Angular. No reparsea HTML ni depende de `data-*` del documento.
- Los rangos reflejan la segmentación actual del renderer: heading/HR en una línea; párrafo, cita, lista completa, tabla y fenced code abarcan las líneas que consume esa rama. Si una línea seleccionada cae dentro de un bloque multilínea, se resalta el bloque completo. Las únicas diferencias visuales son clases asignadas por la UI a wrappers confiables. Los valores de color provienen de tokens CSS existentes y el resaltado no convierte el contenido en ejecutable.
- Raw conserva el Markdown fuente literal; ni el análisis ni el resaltado mutan ese contenido.

## Límites y validación

- U2 no recibe rutas para abrir archivos, no hace llamadas de red y no agrega endpoints. Consume el texto y `path` que U1 ya cargó; `path` no se usa como entrada de análisis ni como HTML.
- El parser delimita candidatos `INVARIANT` de forma determinista incluso ante cierres ausentes/repetidos. Un comentario malformado se devuelve como resultado inválido con línea/motivo; no se evalúa ni se “repara” automáticamente.
- Mantener el sanitizado de `ContentViewComponent` como límite de presentación y el escapado del renderer al formar HTML. No usar bypass de Angular Sanitizer.

## Verificación de seguridad

Probar paridad visible entre `renderMarkdown` y los fragmentos de `renderBlocks` con fixtures de heading, párrafo con continuaciones, lista anidada, blockquote, tabla y fenced code. Sus rangos 1-based deben cubrir exactamente las líneas consumidas por cada rama. Probar HTML crudo (`<script>`, atributos `onerror`, URL `javascript:`), texto con `<`, `&` y comentarios `INVARIANT` malformados: no debe ejecutarse contenido ni alterarse atributos del DOM. Confirmar que el renderer aplica `escapeHtml` antes de generar markup conocido, Angular sanitiza cada fragmento y la app genera wrappers/metadata.
