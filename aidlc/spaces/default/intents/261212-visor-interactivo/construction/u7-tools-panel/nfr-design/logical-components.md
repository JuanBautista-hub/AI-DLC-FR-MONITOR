# Componentes lógicos — U7: panel de herramientas

## Alcance

Inventario de límites funcionales donde aplican controles de rendimiento y seguridad. No representa infraestructura desplegable nueva. Fuentes: `functional-spec.md`, `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md` y `contract-summary.md`.

## Componentes y límites de fallo

| Componente lógico | Responsabilidad | Dependencias/contrato | Fallo y contención |
|---|---|---|---|
| `ToolsPanelComponent` | Componer tarjeta, comparación, acciones de sección y consultas rápidas; mantener selecciones transitorias. | `ViewerStateService`, `VersionHistoryClient`, `BlockActionsComponent`, `AiActionsService`. | Un fallo del panel no bloquea el contenido ni altera borradores. |
| Adaptador de contexto | Proyectar intent, etapa/unidad y estado de rama a la tarjeta sin duplicar la fuente autoritativa. | Estado de vista y respuesta C2; el campo superior `branch` determina rama conocida/null. | Campo ausente se marca desconocido; error parcial no se convierte en `null`. |
| Coordinador de comparación | Recoger las dos rutas y dos `VersionInfo`, validar completitud y pedir confirmación. | C2/C3 para selección; entrega `{base:{path,version},target:{path,version}}` a U4. | Vacío/error/obsolescencia quedan confinados al selector; no sustituyen el artefacto abierto. |
| `DiffEngine` (U4) | Leer versiones C2b y calcular diferencias; U7 no lo duplica. | `VersionHistoryClient`, C2/C2b y `ContentViewComponent`. | Estados de versión ausente, sin diferencias y error los presenta la vista propietaria. |
| Delegador de acciones de sección | Conectar navegación/filtros y las cuatro acciones al propietario existente. | U2 para esquema/filtros; U5 para acción por bloque. | Sin selección se deshabilitan acciones dependientes; no se crea estado paralelo. |
| Lanzador de consultas rápidas | Precargar uno de tres textos en el asistente existente y dejar envío a la persona. | `AiActionsService`/`AiAssistantComponent` de U6. | Si hay solicitud activa, informa rechazo sin duplicar ni limpiar texto. |

## Interacciones

```mermaid
flowchart LR
  ToolsPanel --> ViewerState
  ToolsPanel --> VersionHistoryClient
  VersionHistoryClient --> C2
  ToolsPanel --> StageFileLookup
  StageFileLookup --> C3
  ToolsPanel --> DiffEngine
  DiffEngine --> C2b
  DiffEngine --> ContentView
  ToolsPanel --> BlockActions
  ToolsPanel --> AiActions
  AiActions --> Assistant
```

Fallback textual: el panel coordina estado de vista, historial/listado, diff, acciones por sección y asistente existente. U4 posee C2/C2b y el DiffEngine; U7 solo envía selecciones confirmadas.

## Restricciones y riesgo de integración

- No hay nuevos procesos, servicios desplegados, base de datos, cola ni dependencia externa; todos los componentes viven dentro del artefacto local existente.
- El diseño funcional de U7 depende de que el detalle del intent pueda enumerar etapas y de que C3 entregue una lista utilizable de rutas. La definición C3 consumida no documenta el esquema `stages` de `GET /api/intent` ni la semántica de cada string de `GET /api/stage`; este límite debe resolverse con el propietario del contrato antes de implementar el selector. U7 no amplía por su cuenta el contrato.
- Los fallos de metadatos, listado o IA son aislados y no deben cerrar la vista principal.
