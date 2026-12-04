# User Stories — Mejora de observabilidad del visor

Historias del primer cambio brownfield: representar el estado **real** de intents, etapas y aprobaciones en el visor. Persona: P1 (desarrollador/operador de AI-DLC).

Origen de requisitos: requirements.md (FR1–FR6 y NFR1–NFR5). Contexto del proyecto: business-overview.md, component-inventory.md y team-practices.md.

## Delta frente al visor actual

El visor ya ofrece lista/estado de intents, timeline de etapas, feed de actividad, aprobaciones y toasts (`business-overview.md` y `component-inventory.md`). Estas historias **no rehacen** esas capacidades: cierran huecos concretos para que lo mostrado sea el **estado real** y consistente. Cada historia declara su delta.

Formato INVEST. Prioridad MoSCoW. Criterios de aceptación en BDD (Given/When/Then), ejecutables con Cucumber.js. Desglose por vista/funcionalidad (Q2 = A).

## US1 — Vista de intents

### US1.1 (Must Have) — Lista de intents con estado real

Como desarrollador/operador de AI-DLC, quiero ver la lista de intents con su estado real, para saber en qué está trabajando el flujo sin abrir archivos.

- **Delta**: la lista `listIntents` ya existe; el delta es mostrar el estado *reconciliado* (estado declarado + audit vía `deriveLive`) y marcar intents ilegibles sin romper la lista.
- **AC1.1.1** Dado un workspace con intents, cuando abro la vista de intents, entonces veo cada intent con su estado real: el estado declarado en `aidlc-state.md` se reconcilia con el audit usando `deriveLive` como regla de precedencia (gana el evento de audit más reciente de la etapa).
- **AC1.1.2** Dado que un intent cambia de estado en disco, cuando se publica el evento SSE, entonces la lista se actualiza sin recargar la página.
- **AC1.1.3** Dado un workspace sin intents, cuando abro la vista, entonces veo un estado vacío con un mensaje claro y sin error.
- **AC1.1.4** Dado un intent con datos ilegibles, cuando se lista, entonces se marca como no disponible y el resto de intents se sigue mostrando.
- **AC1.1.5** Dado un intent cuyo `aidlc-state.md` declara una etapa activa pero el audit registra el cierre de esa etapa, cuando se muestra el intent, entonces el estado real refleja el cierre del audit (`deriveLive`) y no el estado declarado.

- **Dependencias**: ninguna. **INVEST**: independiente, pequeña, verificable.

### US1.2 (Must Have) — Progreso por etapa de un intent

Como desarrollador/operador de AI-DLC, quiero ver el progreso por etapa de un intent, para saber cuánto falta y dónde está.

- **Delta**: el progreso por etapa existe; el delta es resaltar la etapa activa *real* y manejar intents sin etapas registradas.
- **AC1.2.1** Dado un intent, cuando lo selecciono, entonces veo sus fases y el estado por etapa (pendiente, activa, completada, omitida).
- **AC1.2.2** Dado que una etapa está en curso, cuando selecciono el intent, entonces la etapa activa se resalta.
- **AC1.2.3** Dado un intent sin etapas registradas, cuando lo selecciono, entonces veo un estado vacío explicativo.

- **Dependencias**: US1.1. **INVEST**: independiente tras US1.1.

## US2 — Vista de etapas (pipeline)

### US2.1 (Must Have) — Timeline de etapas con estado real

Como desarrollador/operador de AI-DLC, quiero ver el timeline de etapas con el estado real, para seguir el avance del flujo de un vistazo.

- **Delta**: `renderPipeline` ya dibuja el timeline; el delta es que refleje el estado real (consistente con `deriveLive`) y no rompa con estados desconocidos.
- **AC2.1.1** Dado un intent, cuando abro el pipeline, entonces veo el orden de fases (initialization → operation) con el estado real de cada etapa.
- **AC2.1.2** Dado que el audit registra actividad de una etapa, cuando cambia, entonces el timeline refleja el nuevo estado.
- **AC2.1.3** Dado un estado de etapa desconocido, cuando se muestra, entonces se etiqueta como desconocido sin romper el timeline.

- **Dependencias**: US1.2. **INVEST**: verificable.

### US2.2 (Must Have) — Etapa activa y sus artefactos

Como desarrollador/operador de AI-DLC, quiero ver la etapa activa y los artefactos que produjo, para revisar el trabajo real de esa etapa.

- **Delta**: el detalle de etapa existe; el delta es listar los artefactos de la etapa activa *real* y mostrar un estado vacío claro cuando no produjo archivos.
- **AC2.2.1** Dado un intent con una etapa activa, cuando abro la etapa, entonces veo los artefactos que produjo.
- **AC2.2.2** Dado que una etapa no produjo archivos, cuando la abro, entonces veo un estado vacío claro.
- **AC2.2.3** Dado un archivo de etapa, cuando lo abro, entonces se muestra su Markdown de forma legible.

- **Dependencias**: US2.1. **INVEST**: verificable.

## US3 — Vista de aprobaciones

### US3.1 (Must Have) — Aprobaciones pendientes con su documento

Como desarrollador/operador de AI-DLC, quiero ver las aprobaciones y preguntas pendientes con el documento a revisar, para decidir sin buscar archivos.

- **Delta**: la vista de aprobaciones existe; el delta es mostrar las pendientes *reales* con su documento y manejar documentos ilegibles sin bloquear el resto.
- **AC3.1.1** Dado que hay una aprobación pendiente, cuando abro la vista de aprobaciones, entonces veo su título, la etapa y el documento a revisar.
- **AC3.1.2** Dado que una aprobación se resuelve en el flujo, cuando se publica el evento, entonces desaparece de pendientes y queda en el historial.
- **AC3.1.3** Dado que no hay aprobaciones pendientes, cuando abro la vista, entonces veo un estado vacío claro.
- **AC3.1.4** Dado que el documento de la aprobación no se puede leer, cuando la muestro, entonces indico que no está disponible sin bloquear el resto.

- **Dependencias**: US1.1. **INVEST**: independiente, verificable.

### US3.2 (Must Have) — Historial de aprobaciones resueltas

Como desarrollador/operador de AI-DLC, quiero ver las aprobaciones resueltas y su decisión, para tener contexto de lo ya decidido.

- **Delta**: hoy se muestran las pendientes; el delta es exponer el historial de decisiones (aprobada/rechazada) con su fecha.
- **AC3.2.1** Dado un intent con aprobaciones resueltas, cuando abro el historial, entonces veo su decisión (aprobada/rechazada) y la fecha.
- **AC3.2.2** Dado un historial vacío, cuando lo abro, entonces veo un estado vacío claro.

- **Dependencias**: US3.1. **INVEST**: verificable.

## US4 — Actividad (Should Have)

### US4.1 (Should Have) — Feed de actividad real con actor

Como desarrollador/operador de AI-DLC, quiero ver el feed de actividad real con su actor, para entender qué hizo el flujo y quién.

- **Delta**: `renderActivity` ya muestra el feed; el delta es que el actor y la hora reflejen el audit real sin recargar.
- **AC4.1.1** Dado que el audit registra eventos, cuando abro el feed, entonces veo los eventos con su actor (agente/subagente) y su hora.
- **AC4.1.2** Dado un evento nuevo, cuando se publica, entonces aparece en el feed sin recargar.
- **AC4.1.3** Dado un audit vacío, cuando abro el feed, entonces veo un estado vacío claro.

- **Dependencias**: US1.1. **INVEST**: verificable.

## US5 — Extras (Could Have)

### US5.1 (Could Have) — Toasts de eventos notables

Como desarrollador/operador de AI-DLC, quiero toasts de eventos notables, para enterarme de lo importante sin mirar una vista.

- **Delta**: `showToast` ya existe; el delta es limitar los toasts a eventos notables con niveles definidos y evitar saturación.
- **AC5.1.1** Dado un evento notable (por ejemplo, una aprobación pendiente), cuando ocurre, entonces aparece un toast con su nivel.
- **AC5.1.2** Dado muchos eventos seguidos, cuando ocurren, entonces los toasts se agrupan o limitan para no saturar.

- **Dependencias**: US4.1. **INVEST**: pequeña, verificable.

## Notas INVEST

Cada historia es independiente dentro de su vista, negociable, valiosa (observabilidad real), estimable en 1–3 días, pequeña y testeable con escenarios BDD. El delta de cada historia deja claro qué se reutiliza del visor actual y qué hueco se cierra. US4 y US5 quedan como Should/Could para no ampliar la frontera del primer cambio (Q3 = A).
