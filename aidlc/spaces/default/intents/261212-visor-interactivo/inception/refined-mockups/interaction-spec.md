# Interaction Spec — Visor `.md` como espacio de trabajo AI-DLC

> Formato: `component-spec-template.md`. Fuentes: `wireframes.md`, `user-flow.md`, `requirements.md`, `stories.md`. Reutiliza Tailwind, `btn`, `tag`.

## OutlinePanel (Panel izquierdo)

| Field | Value |
|---|---|
| Component | `OutlinePanel` |
| Description | Índice jerárquico H1–H6, contador de invariantes y filtros |
| Category | navigation |

### Estados
| State | Description | Trigger |
|---|---|---|
| default | Encabezados y contadores | documento cargado |
| loading | Skeletons | carga |
| error | Mensaje de error del esquema | fallo |
| empty | "Sin secciones" | sin H1–H6 |
| filterEmpty | Mensaje claro | filtro sin coincidencias |

### Inputs / Outputs
- `@Input() headings: Heading[]`; `@Input() invariantCount: number`; `@Input() editable: boolean`.
- `@Output() sectionSelect = EventEmitter<string>()`; `@Output() filterChange = EventEmitter<Filter>()`.

### Accessibility
- `nav`, `aria-label="Esquema del documento"`; Tab a cada encabezado; Enter salta.

## ContentTabs (Centro)

| Field | Value |
|---|---|
| Component | `ContentTabs` |
| Description | Pestañas Previa / Raw / Diff |
| Category | navigation/display |

### Estados
| State | Description | Trigger |
|---|---|---|
| preview | Markdown renderizado | pestaña Previa |
| raw | Texto fuente | pestaña Raw |
| diff | Altas/bajas | pestaña Diff |
| loading | Skeletons | carga |
| error | Mensaje + Reintentar | fallo |
| partial | Aviso de contenido incompleto | lectura parcial |

### Inputs / Outputs
- `@Input() activeTab: 'preview' | 'raw' | 'diff'`; `@Input() content: string`; `@Input() diffParams: DiffParams | null`.
- `@Output() tabChange = EventEmitter<'preview' | 'raw' | 'diff'>()`.

### Accessibility
- `tablist`/`tabpanel`; flechas cambian pestaña; Tab entra/sale; `aria-label` por pestaña.

## BlockActions (acciones por bloque)

| Field | Value |
|---|---|
| Component | `BlockActions` |
| Description | Editar, Preguntar IA, Resumir, Verificar Invariantes |
| Category | action |

### Estados
| State | Description | Trigger |
|---|---|---|
| default | 4 acciones visibles | bloque en hover/focus |
| readOnly | `Editar` oculto (no tooltip) | artefacto no editable |
| busy | Acción en curso | petición IA/guardado |

### Inputs / Outputs
- `@Input() editable: boolean`; `@Input() invariantText: string`.
- `@Output() edit = EventEmitter<void>()`; `@Output() askAi = EventEmitter<string>()`; `@Output() summarize = EventEmitter<string>()`; `@Output() verifyInvariants = EventEmitter<string>()`.

### Verificar Invariantes — regla y resultado
- **Regla:** válido = comentario HTML de **una sola línea** `<!-- INVARIANT: <texto no vacío> -->`, correctamente cerrado.
- **Resultado observable:** recuento (válidas / inválidas) y **listado por línea** indicando `Válido` o `Inválido` con el número de línea y el motivo (`vacío`, `multilínea`, `sin cierre`).

### Accessibility
- `toolbar`; Tab a cada acción; Enter/Space activa; se anuncia la acción y el bloque.

## DiffPanel (Fase 3, panel derecho)

| Field | Value |
|---|---|
| Component | `DiffPanel` |
| Description | Selecciona versión/etapa base y envía parámetros a `ContentTabs` (Diff) |
| Category | navigation |

### Estados
| State | Description | Trigger |
|---|---|---|
| noSelection | Sin base/etapa elegida | apertura |
| loading | Cargando historial/versiones | al abrir |
| noDiff | Sin diferencias | comparación sin cambios |
| error | Error de carga con reintento | fallo |

### Inputs / Outputs
- `@Input() intent: string`; `@Input() stages: string[]`.
- `@Output() compare = EventEmitter<DiffParams>()` (base + etapa) hacia `ContentTabs`.

### Accessibility
- `complementary`, `aria-label="Historial y comparación"`; Tab a selectores; Enter aplica.

## LinkageCard + AiPanel (Fase 3)

- **LinkageCard:** intent, rama (`branch` o `null`), etapa, unidad; `aria-label="Vinculación del artefacto"`.
- **AiPanel / streaming:** `Preguntar IA`/`Resumir` envían el contexto del bloque al Asistente flotante existente; la respuesta llega en **streaming**; estado `idle`/`streaming`/`error`; si la IA no está configurada, aviso con enlace a configuración; en error, mensaje y reintento. El Asistente existente posee streaming/error; el bloque/panel muestran ese estado.

## EditorDual (artefactos editables)

| Field | Value |
|---|---|
| Component | `EditorDual` |
| Description | Edición inline con vista previa; guardado con `mtime`/token |
| Category | input |

### Estados
| State | Description | Trigger |
|---|---|---|
| idle | Solo lectura | apertura |
| editing | Editor activo | `Editar` |
| saving | Guardando | `Guardar` |
| conflict | 409 | cambio externo |
| dirty | "Cambios sin guardar" | texto modificado |

### Inputs / Outputs
- `@Input() artifactPath: string`; `@Input() editable: boolean`; `@Input() activeMtime: number`; `@Input() activeToken: string`.
- `@Output() save = EventEmitter<{ path: string; content: string; baseMtime: number }>()`; `@Output() discard = EventEmitter<string>()`.

### Borrador en sesión (R-03)
- El borrador lo posee **`ArtifactDraftService`** (servicio Angular con `signals` y un mapa por ruta de archivo).
- Sobrevive a cambiar de artefacto o cerrar la vista dentro de la sesión; no persiste tras `F5`/cerrar pestaña.
- Al reabrir un artefacto con cambios pendientes: **banner** con aviso y acciones `Restaurar borrador` / `Descartar`.

### Conflicto 409 (R-08)
- Se conserva el borrador en memoria y se muestra aviso; opciones visibles: **Recargar de disco** (descarta el borrador), **Forzar guardado** (sobrescribe con el borrador) o **Copiar contenido** (al portapapeles).

### Plantillas (R-12)
- La inserción rápida (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`) se renderiza **solo** en la barra de herramientas de `EditorDual`.

### Accessibility
- `<label for>` sobre el editor; Tab/Enter; Escape no descarta sin confirmar; estado de guardado anunciado con `aria-live`.
