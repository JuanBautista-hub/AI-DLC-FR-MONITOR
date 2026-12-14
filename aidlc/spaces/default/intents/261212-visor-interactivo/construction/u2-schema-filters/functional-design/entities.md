# Entidades — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Modelos transitorios derivados del Markdown abierto; no se persisten.
> Fuentes: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`.

```yaml
entities:
  - name: ArtifactAnalysis
    description: Resultado efímero del análisis de un contenido Markdown concreto.
    persistence: none
    identifier: contentRevision
    attributes:
      - name: contentRevision
        logical_type: string
        required: true
        unique: true
        constraints: Contador decimal monotónico por WorkspaceView; empieza en 1 y aumenta al cambiar el contenido efectivo. No es un hash ni una identidad persistente.
      - name: invariantCount
        logical_type: integer
        required: true
        min: 0
        constraints: Cuenta todas las marcas candidatas, válidas e inválidas.
      - name: sections
        logical_type: Section[]
        required: true
        references: Section (propiedad de U1 / ArtifactAnalyzerService)
      - name: invariants
        logical_type: Invariant[]
        required: true
        references: Invariant
      - name: tasks
        logical_type: TaskItem[]
        required: true
        references: TaskItem
    entity_constraints:
      - El análisis se reemplaza cuando cambia el contenido fuente; no es una fuente de verdad persistente.

  - name: Invariant
    description: Marca candidata `INVARIANT` encontrada en una línea Markdown.
    persistence: none
    identifier: id
    attributes:
      - name: id
        logical_type: string
        required: true
        unique: true
        constraints: Derivado como contentRevision:líneaInicial:ordinalGlobal; es único dentro de la vista y se reemplaza al cambiar contentRevision.
      - name: text
        logical_type: string
        required: true
        constraints: Texto interior sin delimitadores; vacío cuando la marca no contiene texto.
      - name: line
        logical_type: integer
        required: true
        min: 1
        constraints: Línea 1-based donde comienza la marca.
      - name: endLine
        logical_type: integer
        required: true
        min: 1
        constraints: Línea 1-based donde termina la marca detectada; igual a line para candidatas de una línea. Si falta el cierre, es la última línea consumida.
      - name: valid
        logical_type: boolean
        required: true
      - name: reason
        logical_type: string|null
        required: true
        allowed_values: null cuando valid=true; explicación no vacía cuando valid=false.
    entity_constraints:
      - Una marca multilínea produce una sola Invariant, localizada en su línea inicial.
      - La identidad es estable solo mientras se conserva la misma contentRevision; no se promete estabilidad entre cargas o sesiones.

  - name: TaskItem
    description: Ítem de tarea Markdown con casilla de verificación.
    persistence: none
    identifier: id
    attributes:
      - name: id
        logical_type: string
        required: true
        unique: true
        constraints: Derivado de contentRevision y número de línea.
      - name: text
        logical_type: string
        required: true
      - name: checked
        logical_type: boolean
        required: true
        default: false
        constraints: `- [ ]` produce false; `- [x]` o `- [X]` produce true.
      - name: line
        logical_type: integer
        required: true
        min: 1
    entity_constraints:
      - Solo se analizan tareas de lista Markdown; texto parecido dentro de un bloque de código no es una tarea.

  - name: FilterSelection
    description: Estado efímero de los dos filtros rápidos de la unidad.
    persistence: none
    identifier: none
    attributes:
      - name: pendingTasks
        logical_type: boolean
        required: true
        default: false
      - name: invariants
        logical_type: boolean
        required: true
        default: false
    entity_constraints:
      - Si ambos valores son true, la selección usa intersección (AND).
      - Si ambos valores son false, no se aplica resaltado por filtros.

relationships:
  - from: ArtifactAnalysis
    to: Invariant
    cardinality: one-to-many
    direction: ArtifactAnalysis contiene Invariant
  - from: ArtifactAnalysis
    to: TaskItem
    cardinality: one-to-many
    direction: ArtifactAnalysis contiene TaskItem
```

`ArtifactAnalysis`, `Invariant`, `TaskItem` y `FilterSelection` son modelos en memoria. No se añaden tablas, persistencia ni endpoints.
