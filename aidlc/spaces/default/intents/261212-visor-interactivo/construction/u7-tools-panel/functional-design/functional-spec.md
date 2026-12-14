# Diseño funcional — U7: panel de herramientas

## Propósito y alcance

`ToolsPanelComponent` reúne el contexto del artefacto abierto, la selección para comparar etapas, las acciones sobre la sección actual y accesos rápidos al asistente. Es una capa de coordinación de UI: no implementa el historial ni calcula diferencias, no crea una conversación de IA paralela y no modifica el motor `aidlc` ni los contratos de servidor.

Este diseño responde a U7 y a FR4.1–FR4.4, FR5.1 y NFR3/NFR6. Consume el contrato C3 existente, el cliente de historial y el `DiffEngine` de U4, las acciones de bloque de U5 y las entradas del asistente de U6. No añade endpoints ni altera C2/C2b, C3, C4 o C5.

## Decisiones funcionales

1. Las consultas rápidas son «Explicar este artefacto», «Identificar dudas y riesgos» y «Proponer próximos pasos». Cada acción abre el asistente existente con la consulta precargada; la persona la revisa y la envía. No se adjunta automáticamente contenido ni se inicia una petición.
2. Para comparar etapas se muestran los artefactos disponibles de la etapa elegida y se exige seleccionar explícitamente el destino. No se infiere correspondencia por nombre. La persona elige explícitamente artefacto y revisión base y artefacto y revisión destino, y confirma la comparación.
3. Las etapas candidatas proceden de `stages` en el detalle del intent obtenido por el endpoint existente `GET /api/intent?name=...`; para cada fase/etapa se obtienen los archivos mediante `GET /api/stage?intent=...&phase=...&stage=...`. Solo se ofrecen etapas con archivos. Si el detalle no se puede cargar, el selector no inventa etapas y muestra estado de error/reintento.
4. El panel consume la rama del campo superior `branch` de la respuesta C2, que representa la rama activa del workspace. `null` significa que el proveedor confirmó que no hay repositorio; campo ausente, carga o error son estados distintos y nunca se presentan como `null`. `meta.branch` no reemplaza el campo superior.
5. La tarjeta de contexto se deriva del estado de vista existente y de los metadatos; no mantiene una copia autoritativa de intent, rama, etapa o unidad.
6. Las acciones de sección reutilizan los componentes y servicios de U2/U5/U6. La selección se basa en la identidad y posición de la sección, no solo en su título.

## Modelo de interacción y datos de vista

El panel recibe el artefacto activo, sus metadatos y la sección seleccionada desde los servicios/estado existentes. Mantiene únicamente estado transitorio de interacción:

| Dato | Significado | Ciclo de vida |
|---|---|---|
| `panelStatus` | `loading`, `ready`, `empty`, `partial` o `error` por fuente | Hasta resolver o cambiar el artefacto |
| `selectedStage` | Etapa elegida para buscar destino | Se reinicia al cambiar el intent |
| `availableArtifacts` | Archivos ofrecidos por la fase/etapa seleccionada mediante C3 | Respuesta vigente del endpoint de etapa |
| `selectedBaseArtifactPath` | Ruta del artefacto actualmente abierto, identidad del lado base | Cambia con el artefacto abierto |
| `selectedBaseVersion` | `VersionInfo` elegido del historial C2 del artefacto base | Se invalida al cambiar el artefacto base |
| `selectedTargetArtifactPath` | Ruta elegida explícitamente de la lista de archivos de la etapa destino | Se invalida al cambiar intent, etapa o artefacto abierto |
| `selectedTargetVersion` | `VersionInfo` elegido del historial C2 del artefacto destino | Se invalida al cambiar el artefacto destino |
| `selectedSection` | Identidad estable de la sección activa | La provee el visor; se invalida si desaparece |
| `pendingQuickPrompt` | Texto precargado en el asistente existente | Hasta que la persona lo edite, envíe o descarte |

Estos nombres describen conceptos de diseño, no nuevos modelos compartidos ni contratos de API.

## Flujos

### Abrir y mostrar el contexto

1. El panel lee intent, etapa/unidad activa y artefacto desde el estado de vista existente.
2. Solicita o reutiliza los metadatos de historial asociados al artefacto abierto.
3. Muestra cada campo cuando su fuente lo resuelve. Rama confirmada `null`, rama conocida, carga, ausencia de historial y error se distinguen visualmente.
4. Si la ruta o el artefacto cambia, descarta resultados tardíos de la consulta anterior y vuelve a calcular el contexto. No afecta borradores del editor.

### Comparar con otra etapa

1. La persona abre el selector. El panel obtiene `stages` del detalle C3 `GET /api/intent?name=...`; cada fila identifica fase y etapa. Para las candidatas consulta C3 `GET /api/stage?intent=...&phase=...&stage=...`; los archivos devueltos se agrupan por unidad cuando `unit` está presente. Solo aparecen destinos con archivos disponibles.
2. El panel consulta C2 (`GET /api/artifact/history?path=...`) para el artefacto actualmente abierto. La ruta de ese artefacto es la ruta base; la persona elige explícitamente una de sus `VersionInfo` como revisión base.
3. La persona elige fase/etapa destino y un archivo de la lista C3. No se selecciona automáticamente por nombre, aunque coincida exactamente.
4. El panel consulta C2 para la ruta destino elegida y la persona elige explícitamente una `VersionInfo` como revisión destino. El `revision` de ambas selecciones es el identificador que C2b requiere; sus `id` identifican las versiones en el `DiffResult`.
5. El panel presenta las dos rutas, etapa/unidad y revisiones y solicita confirmación. La confirmación queda deshabilitada si falta cualquiera de las dos identidades de artefacto o versión.
6. Al confirmar, entrega a U4 una selección con forma `{base: {path, version: VersionInfo}, target: {path, version: VersionInfo}}`. U4/`DiffEngine` usa cada `path` y `version.revision` para leer ambos contenidos por C2b (`GET /api/artifact/content?path=...&revision=...`), calcula la diferencia y entrega `DiffResult` a la vista central. `DiffResult.baseVersion` y `targetVersion` corresponden a `VersionInfo.id`. U7 no implementa otra lectura ni cálculo.
7. Si una ruta o revisión desapareció, la lectura falla o la respuesta es obsoleta, se conserva el documento actual y se muestra el estado correspondiente; no se sustituye silenciosamente ninguna selección.

### Ejecutar una acción de sección

1. Al cambiar la selección de sección, las acciones del panel reflejan la sección vigente.
2. «Saltar» desplaza la vista al encabezado asociado a esa identidad; títulos repetidos no hacen ambiguo el destino.
3. Los filtros rápidos delegan en los filtros existentes de U2. No se implementan filtros paralelos en el panel.
4. «Editar», «Preguntar IA», «Resumir» y «Verificar Invariantes» delegan en las acciones de U5. Para artefactos no editables, «Editar» está oculta o deshabilitada conforme a FR2.3; las acciones de consulta siguen disponibles.
5. Sin sección seleccionada, las acciones que requieren bloque están deshabilitadas y explican cómo activarlas.

### Abrir una consulta rápida

1. La persona pulsa una de las tres consultas rápidas.
2. El panel solicita al asistente flotante existente que se abra con el texto seleccionado como borrador.
3. La persona puede revisar o editar el texto y decide si enviarlo. No se adjunta el documento ni una sección.
4. Si el asistente ya está procesando una petición y no admite otra entrada, el panel comunica el rechazo y no borra ni duplica la entrada pendiente.

## Estados y errores

| Superficie | Estado | Comportamiento |
|---|---|---|
| Contexto | Carga | Indicador accesible; se mantiene legible el artefacto principal |
| Contexto | Parcial | Se muestran los campos disponibles y se identifica cada dato no resuelto |
| Contexto | Sin repositorio confirmado | Rama `null`; no se presenta como error |
| Contexto | Error de metadatos | Mensaje de error y opción de reintentar; nunca se inventa una rama |
| Comparación | Detalle del intent no disponible | Error/reintento; no se ofrece una lista inferida |
| Comparación | Fase/etapa sin archivos | No se ofrece como destino comparable |
| Comparación | Historial vacío | Estado vacío; selección de esa revisión deshabilitada |
| Comparación | Etapa sin artefactos | Mensaje específico; exige otra selección |
| Comparación | Artefacto ausente/error de lectura | Mensaje no destructivo; no cambia la vista actual |
| Comparación | Respuesta obsoleta | Se ignora si la consulta pertenece a otro artefacto o etapa |
| Sección | Sin selección | Acciones contextuales deshabilitadas |
| IA | Solicitud activa/no disponible | Se informa el rechazo o falta de configuración; sin envío automático |

Los errores de API conservan el tratamiento ya establecido por los clientes existentes (incluido RFC 9457 cuando aplique). El panel no interpreta texto de error como HTML.

## Reglas funcionales

- Toda comparación requiere base, etapa destino, artefacto destino seleccionado explícitamente y confirmación.
- Cada lado de la comparación lleva ruta de artefacto y una `VersionInfo` seleccionada explícitamente; el campo `revision` se usa para C2b y `id` para referenciar el resultado Diff.
- La lista de etapas procede del detalle C3 del intent y sus archivos de C3 `GET /api/stage`; no se inventa un endpoint de enumeración.
- Cambiar artefacto o etapa invalida resultados y selecciones dependientes de la selección anterior.
- Las operaciones asíncronas solo actualizan el panel si todavía corresponden al contexto activo.
- Los borradores de edición pertenecen al estado existente de U3 y sobreviven a cambios de artefacto según AC2.4.2; el panel no los limpia.
- La fuente de verdad de cada dato sigue siendo el servicio propietario descrito por los contratos y componentes compartidos.
- Los valores provenientes de metadatos y los textos de consulta se presentan como texto seguro, nunca como HTML ejecutable.

## Accesibilidad

- Panel, selector, resultados y acciones son operables por teclado; foco visible y nombres accesibles describen la acción y su contexto.
- Al abrir un diálogo de confirmación, el foco entra en él; al cerrarlo, vuelve al control que lo abrió.
- Los cambios de carga, vacío, error y resultado se anuncian como mensajes de estado sin mover el foco.
- La información no depende solo del color y conserva el contraste mínimo establecido por NFR3.

## Relaciones entre componentes

```mermaid
flowchart LR
  ToolsPanelComponent --> ViewerStateService
  ToolsPanelComponent --> VersionHistoryClient
  ToolsPanelComponent --> DiffEngine
  ToolsPanelComponent --> BlockActionsComponent
  ToolsPanelComponent --> AiActionsService
  VersionHistoryClient --> ArtifactHistoryHandler
  DiffEngine --> ContentViewComponent
  AiActionsService --> AiAssistantComponent
```

Fallback textual: `ToolsPanelComponent` coordina el estado de vista, el cliente de historial, el motor de diferencias, las acciones de bloque y el servicio del asistente existente. El cliente consulta al handler de historial; el motor entrega el resultado a la vista central; el servicio IA abre/prepara el asistente existente.

## Trazabilidad funcional

| Fuente | Cobertura en este diseño |
|---|---|
| FR4.1, AC4.1.1 | Etapas y archivos descubiertos vía C3; versiones explícitas por C2; solicitud confirmada y completa enviada a U4 |
| FR4.2, AC4.2.1 | Tarjeta de intent, rama, etapa y unidad con estados de datos diferenciados |
| FR4.3, AC4.3.1 | Tres consultas precargadas en el asistente, envío bajo control de la persona |
| FR4.4, AC4.4.1 | Salto, filtros existentes y delegación de las cuatro acciones por sección |
| AC2.2.1–AC2.2.2 | Parámetros explícitos de comparación y preservación de la vista ante artefacto ausente |
| AC2.4.2 | El panel no descarta borradores al cambiar de artefacto |
| AC2.3.2 | Se respeta la política de solo lectura manteniendo activas las consultas |
| NFR2, NFR3, NFR6 | Texto seguro, teclado/foco y estados de carga, vacío, error y parcial |

## Supuestos y límites

- U4 proporciona historial/diff; C3 proporciona detalle del intent y archivos de etapa. El selector combina esas fuentes y U7 coordina la selección.
- U5 proporciona las acciones de bloque; U6 proporciona el asistente, el streaming y su estado de solicitud.
- No se agrega persistencia de selecciones ni de consultas rápidas.
- No se cambia el motor `aidlc`, el backend de IA ni los contratos C2/C2b, C3, C4 y C5.

## Fuentes

- `unit-of-work`: definición y responsabilidades de U7.
- `requirements`: FR4.1–FR4.4, FR5.1 y NFR2/NFR3/NFR6.
- `components`: límites y dependencias de `ToolsPanelComponent`, `DiffEngine`, `BlockActionsComponent` y `AiActionsService`.
- `stories`: AC2.2.1–AC2.2.2 y AC4.1.1–AC4.4.1.
- `contract-summary`: contratos C2/C2b, C3, C4 y C5 consumidos sin modificación.
- Respuestas humanas Q1=A y Q2=A en `functional-design-questions.md`.
