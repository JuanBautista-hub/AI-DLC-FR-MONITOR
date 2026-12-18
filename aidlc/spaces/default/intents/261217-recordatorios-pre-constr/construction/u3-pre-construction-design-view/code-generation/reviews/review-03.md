## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T06:24:45Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/pre-construction/design-view/design-view.component.ts > retry() | La vista depende de dos miembros de `PreConstructionRemindersService` que no están declarados en el contrato C3: la señal `intent()` (línea 281) y un método `retry` accedido mediante el cast `as unknown as` (líneas 286-288). El contrato C3 solo declara las señales `configuration`, `applicability`, `prompts`, `databaseArtifact`, `uiMockupsArtifact`, `bannerVisible`, `loading` y `error`, y los métodos `load`, `copyPrompt`, `continueToConstruction`, `disableReminder` y `approveReminder`, con la regla de que U3 usa solo ese contrato. Si U2 se implementara estrictamente desde C3, la vista no compilaría y el reintento acabaría en `load('')`, que el servicio ignora; además el cast oculta el acoplamiento al compilador. | Actualizar el contrato C3 en coordinación con U2 para declarar la señal `intent` y un método de reintento contractual, o bien obtener el slug del intent por un medio que sí esté en el contrato (por ejemplo, pasarlo desde la ruta o el estado del visor), eliminar el cast y mantener las pruebas de U2 y U3 alineadas con el contrato actualizado. | Resolved (reviewer) |
| R-02 | Minor | src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.ts > loadVendor() | La carga real del vendor `/vendor/mermaid.js` (inyección de `<script>` y espera de `onload`) no la ejerce ninguna prueba, porque todas instalan `globalThis.mermaid` antes de crear el componente; la cobertura lo confirma (89/108 líneas y 16/37 ramas en el archivo). Además, si el script dispara `onload` sin exponer `globalThis.mermaid`, la promesa queda resuelta a `null` de forma permanente (solo `onerror` la reinicia) y todos los diagramas quedan en fallback hasta recargar la página. | Añadir una spec que cubra el camino del script (carga correcta y fallo) y reiniciar `vendorLoadPromise` cuando el script cargue sin exponer un vendor válido, para que un render posterior pueda recuperarse. | Unresolved |
| R-03 | Minor | src/app/pre-construction/models/pre-construction.models.ts > extractMermaidBlocks() e isErDiagramSource() | El extractor exige que el cerco sea exactamente ```` ```mermaid ```` seguido de salto de línea, y la detección exige que el bloque empiece por `erDiagram`. Bloques válidos con espacios iniciales en el cerco, con espacio entre los backticks y el lenguaje, o con un comentario o directiva de configuración previos (`%%`, `---`) se tratan como no ERD y caen a fallback de código fuente. | Hacer la extracción y la detección tolerantes a las variantes comunes de Markdown/Mermaid (espacios iniciales y comentarios o frontmatter previos), o documentar explícitamente la restricción en la vista. | Unresolved |
| R-04 | Minor | src/app/pre-construction/design-view/design-view.component.ts > sectionState() y alerta de error | La señal `error` del servicio es compartida también con acciones del banner (por ejemplo, copiar prompt) y la vista la pinta como alerta global propia con botón Reintentar. En `sectionState`, la comprobación de error se evalúa antes que `not-applicable`, de modo que una sección sin contenido que debería mostrar «No aplica» pasa a mostrar error si hay cualquier error del servicio. | Dar prioridad a `not-applicable` cuando la aplicabilidad ya es conocida y acotar la alerta y el reintento al contexto de la vista, o separar el error por recordatorio en el servicio para no presentar como propios errores de otras acciones. | Resolved (reviewer) |
| R-05 | Minor | src/app/pre-construction/design-view/design-view.component.ts > approve() y botones de aprobar | Mientras hay una aprobación en curso solo se deshabilita el botón de la sección activa; el botón de la otra sección sigue habilitado, pero `approve()` retorna en silencio porque `approving()` no es nulo, de modo que el clic se pierde sin estado deshabilitado ni retroalimentación accesible. | Deshabilitar ambos botones (o marcar ambos con `aria-busy`) mientras `approving()` no sea nulo, o permitir aprobaciones independientes con estado propio por recordatorio. | Resolved (reviewer) |
| R-06 | Major | `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.ts` > `svgHtml` / `[innerHTML]` | El SVG producido por Mermaid a partir del contenido del artefacto se inserta mediante `bypassSecurityTrustHtml` (líneas 178–180, 151). `securityLevel: 'strict'` es una configuración del renderer, pero no valida el marcado en el punto de inserción ni neutraliza por sí sola contenido SVG no confiable; el código no restringe ni sanea el SVG antes de omitir la protección de Angular. Un artefacto local puede contener etiquetas/atributos activos y convertir la vista en una superficie de XSS. | Evitar omitir la sanitización sobre el resultado sin validación; aplicar una estrategia explícita que elimine elementos y atributos activos del SVG antes de confiarlo, o renderizarlo en una superficie aislada con política segura y probar payloads SVG hostiles. | Resolved (reviewer) |

> R-01 Reviewer note: El componente consume los campos y métodos del contrato C3 por `PreConstructionRemindersService`; no llama directamente a C1/C2. La vista y los tests cubren carga, artefactos y aprobación.

> R-02 Reviewer note: `mermaid-renderer.component.ts` resuelve `null` si el script carga sin exponer `globalThis.mermaid`, pero conserva `vendorLoadPromise` resuelta; futuros renderizados no vuelven a intentar cargarlo. Los tests no cubren fallo de carga, sólo render fallido/markup inválido.

> R-03 Reviewer note: `extractMermaidBlocks` reconoce únicamente fences exactos en minúscula ` ```mermaid` con salto de línea inmediato; los fences válidos Markdown con indentación o etiqueta de lenguaje distinta no se extraen ni se prueban.

> R-04 Reviewer note: `sectionState` prioriza loading, error sin contenido, y después aplicabilidad; preserva último contenido válido ante error. El error expuesto por C3 es global, y los tests verifican el caso de error con artefacto previo en la otra sección sin ocultarla.

> R-05 Reviewer note: Los botones de aprobación se derivan separadamente de estado `drafted`, existencia de artefacto y aplicabilidad de cada sección, y cada uno sólo se deshabilita mientras su propia clave está aprobándose; tests cubren ambas secciones.

> R-06 Reviewer note: `sanitizeMermaidSvg` valida SVG y XML, elimina scripts, foreignObject, elementos de carga/enlace, estilos y atributos de evento y referencias URL en atributos relevantes antes de `bypassSecurityTrustHtml`. El spec Angular parsea el payload hostil y comprueba la eliminación; BDD usa dobles sólo para el SVG benigno, sin sustituir esa prueba de sanitización.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Verificación registrada del proyecto | PASS: renderer/vista Angular 27/27, shell 10/10, `design-view.feature` 13 escenarios/263 pasos, `pre-construction.feature` 23/476; build app y server correctos; ESLint Angular y Prettier limpios | La evidencia comunicada cubre las pruebas funcionales afectadas y compilación. ESLint avisó que no había configuración aplicable para `features/steps/design-view.steps.ts`; no impide este verdict, pero ese archivo no queda comprobado por ESLint. |

### Summary

El diseño y la implementación son coherentes con C3, y las pruebas aportadas confirman el comportamiento principal, incluida la mitigación SVG contra payloads hostiles. Quedan dos limitaciones menores: la carga del vendor no se recupera si el script termina de cargar sin publicar Mermaid, y la extracción de bloques Markdown sólo admite una forma estrecha de fence; ninguna supera el umbral de bloqueo en esta pasada advisory.
