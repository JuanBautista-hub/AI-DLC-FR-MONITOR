# Flujo de Usuario — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `intent-statement.md`, `scope-document.md`, `intent-backlog.md`; layout en `wireframes.md`.

## Flujo principal — Explorar y actuar sobre un artefacto

```
Flow: Explorar y actuar sobre un artefacto
Persona: Desarrollador individual que corre AI-DLC en local
Trigger: Abre un artefacto (p. ej. memory.md) desde un intent
Steps:
  1. Vista del intent -> selecciona un artefacto -> se abre el workspace con el documento
  2. Workspace (carga) -> aparecen esquema, contadores y contenido -> éxito
  3. Panel izquierdo -> ve el índice por encabezados, el contador de invariantes y los filtros
  4. Pestañas -> alterna Previa / Raw (y Diff en Fase 2) -> el centro cambia de modo
  5. Acción por bloque -> pulsa Editar / Preguntar IA / Resumir / Verificar Invariantes -> la acción se ejecuta en contexto
  6. Panel derecho -> vinculación al intent y acciones al Asistente IA -> se abre la acción de IA
Success outcome: la persona comprende el artefacto, salta a una sección, filtra y actúa sin salir del visor
Error paths:
  - No hay artefacto -> estado vacío con guía "Selecciona un artefacto"
  - Falla la lectura -> mensaje inline con causa y botón Reintentar; el resto sigue usable
  - Contenido incompleto -> aviso de estado parcial
  - Conflicto al guardar (409) -> relectura y aviso; el borrador se conserva
```

## Flujo secundario — Comparar cambios (Fase 2)

```
Flow: Comparar Cambios
Persona: Desarrollador / revisor
Trigger: Abre la pestaña Comparar Cambios (Diff) en un artefacto versionado
Steps:
  1. Selecciona la versión previa (historial de git) o la etapa a comparar
  2. El centro muestra el diff con altas y bajas resaltadas
  3. Puede volver a Previa/Raw sin perder el contexto
Success outcome: ve qué cambió entre versiones de la misma etapa o entre etapas distintas
Error paths:
  - No hay historial -> aviso "sin versión previa" y se mantiene la lectura
  - Diff muy largo -> se pagina/limita y se avisa
```

## Flujo secundario — Acción de IA sobre un bloque (Fases 2–3)

```
Flow: Preguntar a la IA sobre una sección
Persona: Desarrollador
Trigger: Acción "Preguntar IA" en un bloque/sección
Steps:
  1. La acción toma el texto del bloque como contexto
  2. Se invoca el Asistente IA existente (/api/ai/analyze)
  3. La respuesta llega en streaming y se muestra en el panel derecho o el flotante
Success outcome: obtiene una respuesta anclada a la sección sin salir del visor
Error paths:
  - IA no configurada -> aviso con enlace a configuración
  - Respuesta fallida -> mensaje y reintento; el documento no se altera
```

## Notas de accesibilidad (básica [Q5])

- Recorrido por teclado: toolbar → pestañas → esquema → contenido → panel derecho; foco visible.
- Landmarks: `header`, `nav`, `main`, `complementary`; h1 = nombre del artefacto.
- Contraste de texto principal 4.5:1.

## Cobertura por fase (trazabilidad a proto-Units)

- **Fase 1:** flujo principal en Previa/Raw con esquema, invariantes y filtros (**PU2**, habilitado por **PU1**) y pestañas Previa/Raw (**PU3**).
- **Fase 2:** pestaña Diff (**PU4**) y acciones por bloque (**PU5**).
- **Fase 3:** edición dual (**PU6**) y panel AI-DLC completo con acciones IA (**PU7**).
