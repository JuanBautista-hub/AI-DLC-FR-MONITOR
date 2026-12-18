# Modelo de entidades — Backend de recordatorios Pre-Construction

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md` y `contract-summary.md`.

## Modelo

```yaml
entities:
  - name: ReminderConfiguration
    description: Configuración durable de ambos recordatorios, compartida por todo el proyecto.
    attributes:
      - name: scope
        type: string
        required: true
        unique: true
        allowed_values: [project]
        default: project
      - name: database.enabled
        type: boolean
        required: true
        default: true
      - name: database.mode
        type: string
        required: true
        allowed_values: [optional]
        default: optional
      - name: database.artifact
        type: string
        required: true
        allowed_values: [database-schema.md]
        default: database-schema.md
      - name: database.format
        type: string
        required: true
        allowed_values: [mermaid-er]
        default: mermaid-er
      - name: database.status
        type: string
        required: true
        allowed_values: [pending, drafted, approved, skipped]
        default: pending
      - name: uiMockups.enabled
        type: boolean
        required: true
        default: true
      - name: uiMockups.mode
        type: string
        required: true
        allowed_values: [optional]
        default: optional
      - name: uiMockups.tool
        type: string
        required: true
        allowed_values: [penpot, figma, html-prototype, excalidraw]
        default: penpot
      - name: uiMockups.artifact
        type: string
        required: true
        allowed_values: [ui-mockups.md]
        default: ui-mockups.md
      - name: uiMockups.externalUrl
        type: string
        required: true
        default: ""
        constraints: Vacío o URL http/https válida
      - name: uiMockups.status
        type: string
        required: true
        allowed_values: [pending, drafted, approved, skipped]
        default: pending
    constraints:
      - Solo existe una configuración por proyecto; no hay override persistido por intent.
      - El estado persistido no contiene la aplicabilidad calculada para un intent.
      - La clave lógica de persistencia es preconstruction.reminders.
    relationships:
      - target: DesignArtifact
        cardinality: zero-or-many
        direction: ReminderConfiguration consulta artefactos pertenecientes al intent indicado; no los posee ni persiste.

  - name: DesignArtifact
    description: Proyección de solo lectura de uno de los artefactos de diseño en el intent consultado.
    attributes:
      - name: intent
        type: string
        required: true
        constraints: Slug de un intent existente en el espacio activo
      - name: kind
        type: string
        required: true
        allowed_values: [database-schema, ui-mockups]
      - name: path
        type: string
        required: true
        constraints: Ruta confinada a <record>/inception/pre-construction/
      - name: exists
        type: boolean
        required: true
      - name: content
        type: string-or-null
        required: false
        default: null
      - name: applicability
        type: string
        required: true
        allowed_values: [applies, not-applicable]
        constraints: Valor derivado por intent y por recordatorio; no se persiste
    constraints:
      - La ruta se resuelve con utilidades seguras; no se siguen enlaces ni se sale del registro del intent.
      - La lectura no crea ni modifica archivos en aidlc/.
    relationships: []
```

## Resumen

`ReminderConfiguration` es la única entidad durable y pertenece al proyecto. `DesignArtifact` representa datos observados en un intent concreto y la aplicabilidad es una proyección efímera; no se almacena ni puede mutar la configuración al cambiar de intent.
