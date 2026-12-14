# Entidades — u4-history-diff

> Unit `u4-history-diff` (servidor + UI). Modelos de lectura inmutables; no se añade persistencia.
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md` C2/C2b/C5.

```yaml
entities:
  - name: ArtifactMeta
    description: Contexto AI-DLC inferido para un artefacto dentro de aidlc/.
    persistence: none
    identifier: path
    attributes:
      - name: path
        logical_type: string
        required: true
        constraints: Ruta relativa normalizada bajo aidlc/ que identifica el mismo artefacto en todas las consultas.
      - name: intent
        logical_type: string
        required: true
        constraints: Nombre del directorio de intent del artefacto.
      - name: branch
        logical_type: string|null
        required: true
        constraints: Rama Git activa del workspace o null cuando no hay repositorio.
      - name: stage
        logical_type: string
        required: true
        constraints: Etapa inferida de los segmentos del path.
      - name: unit
        logical_type: string|null
        required: true
        constraints: Unit para paths construction/<unit>/...; null para artefactos de nivel de etapa o intent.

  - name: VersionInfo
    description: Revisión Git de un artefacto dentro del historial alcanzable desde HEAD.
    persistence: none
    identifier: id
    attributes:
      - name: id
        logical_type: string
        required: true
        constraints: Hash completo del commit; único dentro del historial de un path.
      - name: revision
        logical_type: string
        required: true
        constraints: Hash completo validado de commit que acepta C2b.
      - name: commit
        logical_type: string
        required: true
        constraints: Hash completo del commit Git.
      - name: message
        logical_type: string
        required: false
      - name: timestamp
        logical_type: string
        required: false
        constraints: ISO 8601 UTC generado desde el metadato de commit.
      - name: branch
        logical_type: string|null
        required: false
        constraints: Rama activa observada en esta consulta, o null fuera de Git.

  - name: DiffResult
    description: Diferencia calculada entre dos revisiones del mismo artefacto.
    persistence: none
    identifier: id
    attributes:
      - name: id
        logical_type: string
        required: true
      - name: baseVersion
        logical_type: string
        required: true
        constraints: VersionInfo.id de la revisión base.
      - name: targetVersion
        logical_type: string
        required: true
        constraints: VersionInfo.id de la revisión objetivo.
      - name: hunks
        logical_type: DiffHunk[]
        required: true
      - name: truncated
        logical_type: boolean
        required: true
        constraints: true cuando la salida completa excede 1.000 líneas y hunks solo contiene el prefijo mostrado.
      - name: totalLines
        logical_type: number
        required: true
        min: 0
        constraints: Número de líneas del diff completo antes del límite de presentación.

  - name: DiffHunk
    description: Grupo ordenado de líneas añadidas, eliminadas o de contexto.
    persistence: none
    identifier: none
    attributes:
      - name: type
        logical_type: enum
        required: true
        constraints: add | remove | context
      - name: lines
        logical_type: string[]
        required: true
```

Los cuatro modelos son read-only y transitorios. Git es la fuente de versiones; U4 no persiste historial propio ni altera artefactos.

## Extensión aditiva de C5

U4 añade `truncated` y `totalLines` a `DiffResult` para que `ContentViewComponent` pueda señalar resultados parciales; `id`, `baseVersion`, `targetVersion` y `hunks` mantienen la forma existente. Los consumidores que no usan el estado de truncamiento pueden ignorar los campos nuevos conforme a la política aditiva de C5.
