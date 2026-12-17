# Entity Model — u1-pre-construction-skeleton

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md`, `contract-summary.md` y respuestas de `functional-design-questions.md`.

```yaml
entities:
  - name: ReminderConfiguration
    description: Configuración de proyecto de los recordatorios opcionales de Pre-Construction (clave lógica preconstruction.reminders).
    attributes:
      - name: scope
        logical_type: string
        required: true
        unique: true
        allowed_values: ["project"]
        default: "project"
        constraints: "Identifica el ámbito de proyecto; existe una sola configuración por proyecto."
      - name: database
        logical_type: DatabaseReminder
        required: true
        references: DatabaseReminder
      - name: uiMockups
        logical_type: UiMockupsReminder
        required: true
        references: UiMockupsReminder
    constraints:
      - "Persistida en el almacén local del visor bajo la clave preconstruction.reminders (data/viewer.db o data/viewer.json)."
      - "status es gestionado exclusivamente por el servidor; no se acepta en actualizaciones de configuración."
      - "Un valor inválido o ausente se fusiona con los valores por defecto campo a campo sin romper la lectura."
    relationships:
      - target: DatabaseReminder
        cardinality: "1 a 1"
        direction: "ReminderConfiguration contiene DatabaseReminder en database"
      - target: UiMockupsReminder
        cardinality: "1 a 1"
        direction: "ReminderConfiguration contiene UiMockupsReminder en uiMockups"
  - name: DatabaseReminder
    description: Recordatorio opcional del diseño lógico de base de datos.
    attributes:
      - name: enabled
        logical_type: boolean
        required: true
        default: true
        constraints: "true muestra el recordatorio sugerido; false lo oculta completamente."
      - name: mode
        logical_type: string
        required: true
        allowed_values: ["optional"]
        default: "optional"
      - name: artifact
        logical_type: string
        required: true
        allowed_values: ["database-schema.md"]
        default: "database-schema.md"
      - name: format
        logical_type: string
        required: true
        allowed_values: ["mermaid-er"]
        default: "mermaid-er"
      - name: status
        logical_type: string
        required: true
        allowed_values: ["pending", "drafted", "approved", "skipped"]
        default: "pending"
        constraints: "Solo el servidor lo modifica mediante detección de artefacto o acciones."
    constraints:
      - "El artefacto esperado se lee en <record>/inception/pre-construction/database-schema.md del intent seleccionado."
    relationships:
      - target: DesignArtifact
        cardinality: "1 a 0..1"
        direction: "DatabaseReminder referencia por nombre al DesignArtifact kind database-schema"
  - name: UiMockupsReminder
    description: Recordatorio opcional de mockups refinados.
    attributes:
      - name: enabled
        logical_type: boolean
        required: true
        default: true
        constraints: "true muestra el recordatorio sugerido; false lo oculta completamente."
      - name: mode
        logical_type: string
        required: true
        allowed_values: ["optional"]
        default: "optional"
      - name: tool
        logical_type: string
        required: true
        allowed_values: ["penpot", "figma", "html-prototype", "excalidraw"]
        default: "penpot"
      - name: artifact
        logical_type: string
        required: true
        allowed_values: ["ui-mockups.md"]
        default: "ui-mockups.md"
      - name: externalUrl
        logical_type: string
        required: true
        default: ""
        constraints: "Vacío o URL http/https válida."
      - name: status
        logical_type: string
        required: true
        allowed_values: ["pending", "drafted", "approved", "skipped"]
        default: "pending"
        constraints: "Solo el servidor lo modifica mediante detección de artefacto o acciones."
    constraints:
      - "El artefacto esperado se lee en <record>/inception/pre-construction/ui-mockups.md del intent seleccionado."
    relationships:
      - target: DesignArtifact
        cardinality: "1 a 0..1"
        direction: "UiMockupsReminder referencia por nombre al DesignArtifact kind ui-mockups"
  - name: DesignArtifact
    description: Artefacto de diseño Pre-Construction leído del intent seleccionado.
    attributes:
      - name: path
        logical_type: string
        required: true
        unique: true
        constraints: "Ruta relativa confinada a <record>/inception/pre-construction/ del intent seleccionado."
      - name: kind
        logical_type: string
        required: true
        allowed_values: ["database-schema", "ui-mockups"]
      - name: exists
        logical_type: boolean
        required: true
      - name: content
        logical_type: string
        required: false
        constraints: "Nulo si no existe o no se puede leer."
    constraints:
      - "Solo lectura: el dominio nunca escribe en los archivos de artefactos ni en archivos de solo lectura del intent."
    relationships:
      - target: ReminderConfiguration
        cardinality: "0..1 a 1"
        direction: "Cada DesignArtifact es referenciado por el recordatorio que lo espera"
  - name: ReminderApplicability
    description: Estado derivado y no persistido que indica si cada recordatorio aplica al intent seleccionado.
    attributes:
      - name: intent
        logical_type: string
        required: true
        constraints: "Slug del intent seleccionado."
      - name: database
        logical_type: string
        required: true
        allowed_values: ["applies", "not-applicable"]
      - name: uiMockups
        logical_type: string
        required: true
        allowed_values: ["applies", "not-applicable"]
    constraints:
      - "Derivado en cada lectura/evaluación; cambiar de intent no modifica el estado persistido."
  - name: PromptSet
    description: Prompts autogenerados por recordatorio para copiar y pedir el artefacto a la IA.
    attributes:
      - name: database
        logical_type: string
        required: true
        constraints: "Texto exacto del prompt de database."
      - name: uiMockups
        logical_type: string
        required: true
        constraints: "Texto exacto según tool (penpot, figma, html-prototype o excalidraw)."
```

## Resumen del conjunto de entidades

- **ReminderConfiguration** es la raíz: agrupa los dos recordatorios (`DatabaseReminder` y `UiMockupsReminder`) y se persiste una vez por proyecto.
- **DesignArtifact** representa la lectura de solo lectura de `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` del intent seleccionado.
- **ReminderApplicability** y **PromptSet** son valores derivados que el backend calcula para el intent seleccionado; no se persisten.
