# Functional Spec — u2-schema-filters

> Unit `u2-schema-filters` (kind `ui`). Extiende el analizador e índice entregados por U1.
> Implementa US1.2, US1.3 y la parte de validación local de US3.3: AC1.2.1, AC1.3.1–AC1.3.3 y AC3.3.1–AC3.3.2.
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`.

## Alcance

Completar `ArtifactAnalyzerService` con análisis transitorio de tareas e invariantes, validar marcas localmente, presentar el total y conectar los dos filtros rápidos de `OutlinePanelComponent` con el resaltado en el contenido. U2 no implementa acciones por bloque, edición ni persistencia.

## Flujos

### WF1 — Analizar contenido abierto

1. `WorkspaceViewComponent` recibe el contenido Markdown cargado por U1.
2. `WorkspaceViewComponent` asigna una revisión decimal creciente al análisis: empieza en 1 y se incrementa al seleccionar otro artefacto o cuando cambia el texto del artefacto actual; si siguen seleccionados el mismo path y el mismo texto, conserva la revisión.
3. `ArtifactAnalyzerService` deriva encabezados, tareas e invariantes del mismo contenido y conserva líneas 1-based. Los IDs de invariantes son `<revisión>:<línea inicial>:<ordinal global>` y solo son estables dentro de esa revisión.
4. Los bloques de código cercados no contribuyen a tareas o invariantes; los delimitadores y ejemplos de código no se cuentan como contenido del documento.
5. Cada cambio de revisión sustituye el análisis completo anterior; el análisis no hace llamadas de red ni escribe archivos. Una recarga inicia una revisión nueva y no promete IDs estables entre sesiones.

### WF2 — Contador de invariantes

1. El panel izquierdo recibe `invariantCount` de `ArtifactAnalysis`.
2. El contador incluye todas las marcas candidatas `INVARIANT`, sean válidas o inválidas, para que las inválidas también puedan localizarse y corregirse.
3. Si no hay marcas, presenta `0`; al cambiar el documento, se actualiza con el nuevo análisis.

### WF3 — Filtro de tareas pendientes

1. El usuario activa/desactiva «Tareas pendientes» con un control accesible.
2. Activado: se resaltan las líneas de `TaskItem` no marcadas (`- [ ]`). Las tareas completas (`- [x]`, `- [X]`) no se resaltan.
3. El control no oculta texto ni cambia el Markdown original; Raw sigue mostrando el texto exacto.

### WF4 — Filtro de invariantes y composición

1. El usuario activa/desactiva «Invariantes» de forma independiente.
2. Activado: se resaltan las líneas de todas las marcas candidatas, incluidas las inválidas.
3. Cada resultado filtrable se representa por números de línea fuente. Con ambos filtros activos, se intersectan esos conjuntos de líneas (AND): una línea se resalta solo si cumple ambos predicados.
4. Si hay filtros activos y no quedan coincidencias, el panel informa `Sin coincidencias con los filtros activos`; el contenido permanece visible.
5. El recorrido seguro de líneas de U1 produce `RenderedBlock { html, startLine, endLine, kind }` por bloque superior. Heading/HR cubren una línea; párrafo, cerca, cita, tabla o lista abarcan las líneas consumidas por el renderer. `ContentViewComponent` resalta el wrapper creado por Angular si su rango contiene una línea seleccionada. No lee atributos del Markdown ni parsea el HTML resultante. Raw se mantiene intacto.

### WF5 — Verificar invariantes localmente

1. El consumidor de validación obtiene las marcas del análisis existente.
2. Una candidata empieza en cada `<!--` seguido opcionalmente de espacios y la palabra `INVARIANT`, fuera de bloques cercados de código; cada inicio crea una entrada y aumenta el contador.
3. La candidata termina en el primer `-->` posterior antes de otra apertura; si aparece otra apertura antes del cierre, termina justo antes de ella. Si nunca aparece un cierre, termina en EOF. Varias aperturas en la misma línea se procesan como candidatas independientes.
4. Una candidata es válida solo si ocupa una línea completa (se permiten espacios exteriores), contiene `:` y texto no vacío, y tiene cierre `-->` en esa misma línea: `<!-- INVARIANT: <texto no vacío> -->`.
5. Una candidata inválida conserva `line` como la línea de apertura, `endLine` como el final detectado y un motivo concreto (texto vacío, separador ausente, cierre ausente, multilinea o apertura repetida). Contador y filtro usan siempre la línea inicial.
6. La validación es determinista y local; no requiere IA y no corrige el documento.

## Vista de datos (derivada)

`ArtifactAnalysis` agrupa `Section[]` de U1, `Invariant[]` y `TaskItem[]`. Las invariantes tienen identidad estable dentro de una revisión del contenido, texto, línea, `valid` y motivo opcional. Las tareas tienen texto, línea y estado marcado. `FilterSelection` conserva dos booleanos independientes, solo en memoria.

## Máquina de estados del filtro

| Estado | Significado | Transición |
|--------|-------------|------------|
| `inactive` | Ningún filtro activo | Activar tareas → `tasks`; activar invariantes → `invariants`. |
| `tasks` | Solo tareas pendientes | Activar invariantes → `both`; desactivar tareas → `inactive`. |
| `invariants` | Solo marcas INVARIANT | Activar tareas → `both`; desactivar invariantes → `inactive`. |
| `both` | Ambos predicados activos (AND) | Desactivar uno → estado del filtro restante; desactivar ambos → `inactive`. |
| `empty-result` | Estado derivado: filtros activos sin coincidencias | Cambiar contenido/filtros recalcula y vuelve al estado con coincidencias o `inactive`. |

## Reglas de comportamiento

- **R1 / BR1.2**: el contador representa todas las marcas candidatas; con 12 muestra 12 y con cero muestra `0`.
- **R2 / BR1.3**: tareas sin marcar se resaltan; tareas marcadas no.
- **R3 / BR1.4**: el filtro de invariantes resalta toda marca candidata, sea válida o inválida.
- **R4 / BR1.5**: los filtros se activan por separado; ambos activos se combinan con AND y un resultado vacío tiene mensaje claro.
- **R5 / BR3.3**: comentarios correctos de una línea y texto no vacío son válidos; vacíos, multilínea o mal cerrados son inválidos con línea y motivo.
- **R6**: el servicio es puro respecto del documento; no muta el texto, no persiste estado y no llama servicios externos.
- **R7**: todas las vistas usan el mismo `contentRevision`; una nueva revisión invalida los IDs y reemplaza el resultado previo.

## Vista ER (derivada)

```mermaid
erDiagram
  ArtifactAnalysis ||--o{ Invariant : deriva
  ArtifactAnalysis ||--o{ TaskItem : deriva
  ArtifactAnalysis ||--o{ Section : conserva
  ArtifactAnalysis ||--|| FilterSelection : presenta
```

Fallback textual: `ArtifactAnalysis` deriva cero o más `Invariant` y `TaskItem`, conserva las `Section` de U1 y se presenta con un `FilterSelection` efímero. No se persiste ninguna entidad.
