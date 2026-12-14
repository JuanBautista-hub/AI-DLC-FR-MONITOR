# Componentes frontend — U7: panel de herramientas

## Jerarquía

```text
ToolsPanelComponent
├── ContextCard
│   ├── IntentIdentity
│   ├── BranchStatus
│   └── ActiveStageUnit
├── StageComparisonSelector
│   ├── BaseRevisionPicker
│   ├── TargetStagePicker
│   ├── TargetArtifactPicker
│   └── ComparisonConfirmation
├── SectionActions
│   ├── JumpToSection
│   ├── QuickFilters
│   └── BlockActionLauncher
└── QuickAssistantPrompts
```

Los nodos internos son responsabilidades de presentación dentro de `ToolsPanelComponent`, no una decisión de crear componentes Angular separados. Se reutilizan `VersionHistoryClient`, `DiffEngine`, `ViewerStateService`, `BlockActionsComponent` y `AiActionsService`.

## Entradas, salidas y estado local

| Entrada conceptual | Uso |
|---|---|
| `activeArtifact` | Identifica el archivo abierto y cambia el contexto del panel |
| `activeIntent`, `activeStage`, `activeUnit` | Alimentan la tarjeta desde el estado de vista |
| `selectedSection` | Determina destino de salto y acciones disponibles |
| `intentDetailState` | Unión discriminada `loading | ready | error`; en `ready`, el detalle C3 contiene `stages: Record<phase, {name,status,action}[]>` para enumerar las etapas conocidas |
| `stageFilesState` | Unión `loading | ready | empty | error`; en `ready`, lista C3 de `{unit,name,path,size,mtimeMs,rank}` para la fase/etapa elegida |
| `historyMetadataState` | Unión `loading | ready | partial | error`; en `ready`, `meta`, `versions` y rama del campo superior C2: string o `null`; campo superior ausente produce `partial/unknown`, nunca `null` |
| `sectionEditability` | Determina disponibilidad de «Editar» según la política existente |

| Salida/acción conceptual | Destino |
|---|---|
| `compareRequested({base:{path,version}, target:{path,version}})` | U4 `DiffEngine` y pestaña central Diff, tras confirmación; cada `version` es una `VersionInfo` de C2 que contiene `id` y `revision` |
| `jumpRequested(sectionIdentity)` | Navegación de contenido existente |
| `filterRequested(filter)` | Filtros rápidos existentes de U2 |
| `blockActionRequested(action, sectionIdentity)` | Acciones de bloque de U5 |
| `assistantPromptRequested(prompt)` | Asistente existente a través de U6 |

El estado local se limita a fase/etapa, archivos, las rutas y `VersionInfo` elegidas para ambos lados, confirmación, estado de carga/error y consulta rápida pendiente. La ruta base siempre es `activeArtifact.path`; la ruta destino viene de un archivo C3 elegido explícitamente. No se infiere ninguna ruta por nombre. Ninguna selección es persistente ni sustituye al estado de dominio de los componentes propietarios.

## Interacciones

- Cambio de artefacto: cancelar lógicamente respuestas anteriores, invalidar selección de etapa/base/destino y refrescar metadatos; conservar borradores externos al panel.
- Cambio de etapa destino: invalidar archivo y revisión destino, cargar archivos con C3 y exigir selección explícita.
- Selección de ruta base/destino: consultar C2 por cada ruta y exigir selección explícita de `VersionInfo` de cada historial.
- Confirmación de comparación: emitir ambas rutas y versiones visibles, incluidas `id` y `revision`; bloquear confirmación mientras falte un dato o exista una carga/error.
- Cambio de sección: actualizar las acciones; deshabilitar las que requieren sección si no hay selección.
- Acción rápida: transferir texto precargado al asistente sin iniciar envío.

## Accesibilidad y seguridad de presentación

- Controles con etiquetas accesibles y orden de tabulación coherente; foco visible en todos los controles.
- Anuncio no intrusivo de estados asíncronos y de errores.
- Restaurar el foco al control iniciador al cerrar confirmación o asistente si el componente lo administra.
- Escapar/renderizar como texto los nombres de archivos, etapa, rama y consultas suministrados por el workspace.
