# Entidades — u3-edit-drafts

> Unit `u3-edit-drafts` (`ui`). Drafts efímeros por ruta; no se persisten ni se envían hasta que la persona guarda.
> Fuentes: `unit-of-work.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md`.

```yaml
entities:
  - name: Draft
    description: Contenido Markdown temporal que la persona está editando para una ruta de artefacto concreta.
    persistence: none
    identifier: path
    attributes:
      - name: path
        logical_type: string
        required: true
        unique: true
        constraints: Ruta permitida del artefacto dentro del intent; una entrada por path.
      - name: content
        logical_type: string
        required: true
      - name: baseMtime
        logical_type: number
        required: true
        min: 0
        constraints: mtimeMs del documento recibido por GET cuando se creó/inicializó el borrador; no se refresca silenciosamente ante un 409.
      - name: error
        logical_type: string|null
        required: true
        default: null
        constraints: Mensaje del último error de guardado, nunca texto interno sensible del servidor.
    entity_constraints:
      - ArtifactDraftService es el único propietario del Map de Drafts.
      - `dirty` se deriva comparando content con el contenido actualmente cargado del mismo path; no se guarda como fuente de verdad.
      - Guardar correctamente borra el Draft; cerrar/minimizar/cambiar de artefacto no lo borra.
      - Recargar después de un conflicto borra el Draft solo tras acción explícita; F5 o cierre de pestaña vacía todo el Map por vida de sesión.
```

No se añaden entidades persistidas, tablas ni columnas.
