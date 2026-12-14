# User Stories — Visor `.md` como espacio de trabajo AI-DLC

> Fuente: `requirements.md` (FR1–FR6, NFR1–NFR6). Persona P1 (el desarrollador de AI-DLC). Historias por feature (FR1–FR6). Formato "Como P1, quiero … para …". Prioridad MoSCoW.

## US1 — Esquema y filtros (FR1)

**US1.1 (Must)** Como P1, quiero ver un índice jerárquico por encabezados H1–H6 y saltar a una sección, para navegar un artefacto largo sin desplazarme a mano.
- AC1.1.1 Dado un `.md` con encabezados de H1 a H6, cuando lo abro, entonces el panel izquierdo los lista de forma jerárquica por nivel y al pulsar uno el contenido salta a la sección.
- AC1.1.2 Dado un `.md` sin encabezados, cuando lo abro, entonces el índice muestra un estado vacío claro (sin lista).

**US1.2 (Must)** Como P1, quiero ver el contador de invariantes, para saber cuántas marcas `<!-- INVARIANT: ... -->` tiene el documento.
- AC1.2.1 Dado un documento con 12 invariantes, cuando lo abro, entonces el contador muestra 12; con cero invariantes, entonces muestra `0`.

**US1.3 (Must)** Como P1, quiero filtrar tareas pendientes e invariantes, para centrarme en lo que queda por hacer.
- AC1.3.1 Dado un documento con tareas `- [ ]` y `- [x]`, cuando activo el filtro de tareas pendientes, entonces solo se resaltan las no marcadas.
- AC1.3.2 Dado el filtro de invariantes, cuando lo activo, entonces se resaltan las líneas con `<!-- INVARIANT -->`.
- AC1.3.3 Dado un documento donde ningún bloque cumple el filtro activo, entonces los filtros rápidos muestran un estado vacío claro.

## US2 — Modos de vista y edición (FR2)

**US2.1 (Must)** Como P1, quiero alternar entre Vista Previa y Código Fuente (Raw), para ver el render o el texto exacto.
- AC2.1.1 Dado un documento abierto, cuando pulso `Raw`, entonces veo el texto fuente; cuando pulso `Vista Previa`, entonces veo el Markdown renderizado.

**US2.2 (Should)** Como P1, quiero ver el diff en la pestaña central `Comparar Cambios (Diff)` entre versiones previas y entre etapas, para revisar qué cambió.
- AC2.2.1 Dado un artefacto con historial git, cuando abro `Comparar Cambios`, entonces la pestaña central muestra las altas y bajas frente a la versión base indicada.
- AC2.2.2 Dado un artefacto base y una etapa a comparar, cuando la pestaña `Diff` recibe esos parámetros, entonces muestra el diff entre ambos; si falta el artefacto en la etapa comparada, entonces se avisa y no se rompe la vista.

**US2.3 (Should)** Como P1, quiero editar artefactos editables en modo dual y verlos en solo lectura si no lo son, para no tocar los gestionados por el motor.
- AC2.3.1 Dado un `.md` editable del intent (no `memory.md`, `aidlc-state.md` ni `audit/`), cuando pulso `Editar`, entonces puedo editar y previsualizar.
- AC2.3.2 Dado `memory.md`, `aidlc-state.md` o cualquier archivo bajo `audit/`, cuando lo abro, entonces `Editar (Modo dual)` y `Editar` por bloque están ocultos o deshabilitados con tooltip, y las acciones de consulta siguen activas.

**US2.4 (Should)** Como P1, quiero guardar con detección de conflicto y conservar el borrador, para no perder trabajo.
- AC2.4.1 Dado un documento editado, cuando guardo y el archivo cambió en disco, entonces recibo un 409 y el borrador se conserva.
- AC2.4.2 Dado un borrador en memoria, cuando cambio de artefacto o cierro la vista en la misma sesión, entonces el borrador sigue; tras `F5` o cerrar la pestaña, entonces no persiste.
- AC2.4.3 Dado un documento editado sin cambios externos (el `mtime`/token coincide), cuando guardo, entonces `PUT /api/file` retorna `200`, se actualiza el `mtime` en sesión y se limpia el estado "cambios sin guardar".

## US3 — Acciones contextuales (FR3)

**US3.1 (Should)** Como P1, quiero acciones por bloque (`Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes`), para actuar sin salir del visor.
- AC3.1.1 Dado un bloque seleccionado, cuando pulso `Editar`, entonces se abre el editor en esa sección si es editable; `Preguntar IA` y `Resumir` abren/envían el contexto de la sección al Asistente IA; y `Verificar Invariantes` ejecuta la validación de US3.3.

**US3.2 (Should)** Como P1, quiero preguntar a la IA y resumir usando el bloque como contexto, para obtener respuestas ancladas.
- AC3.2.1 Dado un bloque, cuando pulso `Preguntar IA` o `Resumir`, entonces la petición incluye el texto del bloque y la respuesta llega en streaming.

**US3.3 (Should)** Como P1, quiero verificar invariantes localmente, para validar marcas sin depender de la IA.
- AC3.3.1 Un invariante es válido si es un comentario HTML de una sola línea con formato `<!-- INVARIANT: <texto no vacío> -->` (sin saltos de línea internos ni etiquetas sin cerrar). Dado un documento con marcas válidas, cuando pulso `Verificar Invariantes`, entonces se reportan como válidas.
- AC3.3.2 Dado un documento con marcas inválidas (vacías `<!-- INVARIANT: -->`, multilínea o mal cerradas), cuando pulso `Verificar Invariantes`, entonces se reportan como inválidas indicando la línea y el motivo.

**US3.4 (Could)** Como P1, quiero insertar plantillas de sección desde `Editar`, para crear secciones canónicas.
- AC3.4.1 Dado un artefacto editable, cuando en `Editar` inserto una plantilla (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`), entonces se añade el texto de la plantilla.

## US4 — Panel lateral AI-DLC (FR4)

**US4.1 (Could)** Como P1, quiero un selector de historial/etapas en el panel derecho, para elegir la versión base y enviar los parámetros de comparación a la vista `Diff`.
- AC4.1.1 Dado un intent con varias etapas, cuando abro el selector del panel, entonces se listan las etapas y, al elegir la base y una etapa a comparar, se envían esos parámetros a la pestaña `Comparar Cambios (Diff)` de US2.2 para renderizar el diff.

**US4.2 (Could)** Como P1, quiero una tarjeta de vinculación (intent, rama Git, etapa, unidad), para saber el contexto del artefacto.
- AC4.2.1 Dado un artefacto abierto, cuando miro el panel, entonces veo intent, rama (o `null` sin repo), etapa y unidad/etapa activa.

**US4.3 (Could)** Como P1, quiero acciones rápidas al Asistente IA, para consultarlo sin buscar el flotante.
- AC4.3.1 Dado el panel, cuando pulso una acción del Asistente, entonces se abre el flotante con esa consulta.

**US4.4 (Could)** Como P1, quiero acciones observables por sección, para navegar y filtrar desde el panel.
- AC4.4.1 Dada una sección, cuando pulso "saltar", entonces el contenido va a su encabezado; "filtrar" aplica los filtros rápidos; y puedo abrir cualquiera de las 4 acciones del bloque.

## US5 — Integración técnica (FR5)

**US5.1 (Must)** Como P1, quiero que el visor lea los endpoints existentes y un endpoint nuevo de historial/metadatos, para no tocar el motor `aidlc`.
- AC5.1.1 Dado un artefacto, cuando pido su historial, entonces un endpoint del backend propio devuelve versiones y la rama (`branch` o `null`), sin modificar el motor.
- AC5.1.2 Dado `memory.md`, `aidlc-state.md` o un archivo bajo `audit/`, cuando intento guardarlo, entonces el backend responde `403` (application/problem+json) y el contenido en disco queda intacto.

**US5.2 (Should)** Como P1, quiero un render Markdown fiel y seguro, para ver bien el documento sin ejecutar su HTML.
- AC5.2.1 Dado un Markdown con HTML crudo, cuando se renderiza, entonces el HTML se sanitiza y no se ejecuta.

**US5.3 (Should)** Como P1, quiero un diff fiable, para comparar versiones con claridad.
- AC5.3.1 Dado dos textos, cuando se comparan, entonces se muestran las diferencias con una librería de diff.

## US6 — Calidad en CI (FR6)

**US6.1 (Must)** Como P1, quiero que el CI verifique cobertura y lint, para no integrar cambios sin calidad.
- AC6.1.1 Dado un PR a `main`, cuando corre el CI, entonces verifica 80 % de cobertura en Angular y servidor y ejecuta lint/formato.

## Notas INVEST

- Todas las historias son independientes por feature, estimables y testables con sus AC en Given/When/Then.
- Dependencias: US2.2/US4.1 dependen del endpoint de historial (US5.1); US3.2/US4.3 dependen del Asistente IA existente; US4.2 depende de US5.1 para la rama.
