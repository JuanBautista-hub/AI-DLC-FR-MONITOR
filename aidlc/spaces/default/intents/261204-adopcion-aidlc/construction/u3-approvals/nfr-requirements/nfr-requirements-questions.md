# NFR Requirements — U3 (u3-approvals)

Requisitos no funcionales de la vista de aprobaciones (pendientes + historial de decisiones). Ajusta cada `[Answer]:`.

## Q1. [Quality] Alcance de las dos listas de la vista de aprobaciones

La vista de aprobaciones tiene dos listas: las aprobaciones pendientes y el historial de decisiones. El modelo compartido `ApprovalView` (contratos C1 y C3) no lleva identificador de intent, pero la historia US3.2 habla de «un intent con aprobaciones resueltas». De tu respuesta depende si hay que pedir un campo nuevo al modelo compartido (dueño: U1) y si las decisiones de un intent pueden verse desde otro.

A. Ambas listas son de **todo el espacio de trabajo**: se muestran todas las aprobaciones pendientes y todas las decisiones registradas, sin filtrar por intent; `ApprovalView` no necesita identificador de intent.
B. Ambas listas son **del intent seleccionado**: hace falta el identificador de intent en `ApprovalView` (cambio en el modelo compartido C3, dueño U1) para poder filtrar.
C. Las pendientes son de todo el espacio de trabajo y el historial es del intent seleccionado.
X. Other (please specify)

[Answer]:A

## Q2. [Quality] Volumen del historial y forma de presentarlo

El historial de decisiones es la única lista del visor que crece sin límite: cada aprobación resuelta añade una fila y ninguna se retira. Las pendientes, en cambio, se vacían al resolverse. De tu respuesta depende si la vista necesita un tope o paginación.

A. Sin paginación: el historial carga todas las decisiones y las muestra en una sola lista; en local se esperan pocas decenas.
B. Con tope: el historial muestra como máximo las 100 decisiones más recientes y el resto queda accesible bajo demanda.
X. Other (please specify)

[Answer]:B

## Q3. [DevSecOps] Qué situación produce el estado «documento no disponible»

El criterio AC3.1.4 pide avisar cuando el documento de una aprobación no se puede leer, sin bloquear el resto de la lista. Hoy no está definido qué dispara ese estado: el modelo `ApprovalView` solo lleva `documentPath` y el contrato del visor de documentos (C4) solo expone una salida de cierre, así que la vista no puede observar los estados de error del propio visor. De tu respuesta depende si hace falta un cambio de contrato.

A. «No disponible» significa que la aprobación **no tiene documento** (`documentPath` vacío): la vista lo detecta sin pedir nada y lo muestra como aviso.
B. «No disponible» significa que el documento **no se puede leer** (la ruta existe pero el backend responde con error): la vista lo detecta al pedirlo y lo muestra como aviso.
C. La vista trata las dos situaciones como un único estado «no disponible» y el backend decide cuál es.
X. Other (please specify)

[Answer]:A
