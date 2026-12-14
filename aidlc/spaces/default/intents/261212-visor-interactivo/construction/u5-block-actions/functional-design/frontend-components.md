# Componentes frontend — U5

## Jerarquía y responsabilidades

| Componente | Responsabilidad |
|---|---|
| `ContentViewComponent` | Expone selección por bloque en Previa; deriva la ubicación del mapa de líneas existente y conserva Previa, Raw y Diff. |
| `BlockActionsComponent` | Recibe el contexto actual y si el documento es editable; muestra las cuatro acciones según corresponda; emite intención de edición o IA y muestra resultados de invariantes. U7 puede reutilizarlo con su propia selección. |
| `EditorPanelComponent` | Reutiliza borrador, vista previa y guardado U3; acepta el destino inicial de edición e inserta una de las cuatro plantillas en el borrador. |
| `ArtifactAnalyzerService` | Fuente única para la validez y el motivo de las marcas de invariantes; U5 solo delimita resultados al rango activo. |

## Entradas, estado y eventos

- El contexto contiene ruta, `contentRevision`, rango inclusivo `startLine`/`endLine`, Markdown fuente y la identidad del encabezado si existe. Previa y panel reutilizan el mismo resolvedor de secciones descrito en `functional-spec.md`. La ruta o revisión nueva invalida el contexto anterior incluso si las líneas siguen presentes.
- Al activar `Editar`, el anfitrión abre el editor existente y le pasa el contexto de enfoque; no crea un segundo servicio de borradores ni cambia `baseMtime`. El anfitrión también conecta la salida `ask`/`summarize` al consumidor U6 cuando esté disponible y suministra al menú ese estado de disponibilidad. Verificar Invariantes presenta `line`, `valid` y `reason` del analizador U2.
- El editor usa su control de texto como fuente de la posición del cursor. Tras insertar, conserva foco, actualiza la vista previa y permite guardar por el flujo normal. No hay guardado implícito.

## Interacción y verificación

Controles con botones nativos, nombres visibles, foco visible y `data-testid`. El resultado de invariantes distingue válidos e inválidos con texto, línea y motivo; los cambios de estado se anuncian sin mover el foco. Verificar edición contextual en Markdown editable, consultas en solo lectura, borrador previo intacto salvo la inserción solicitada, reinicio de selección al cambiar de artefacto y que Raw/Diff sigan operativos.
