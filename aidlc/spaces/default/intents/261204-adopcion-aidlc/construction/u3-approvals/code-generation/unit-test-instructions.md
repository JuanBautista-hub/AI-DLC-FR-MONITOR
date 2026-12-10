# Unit Test Instructions — U3 (u3-approvals)

## Frameworks

- **BDD**: Cucumber.js (`features/approvals.feature` + `features/steps/approvals.steps.ts`).
- **Unitarias**: TestBed (Karma/Jasmine).

## Comandos (scoped a esta unidad)

- BDD: `npx cucumber-js features/approvals.feature`
- Unitarias: `npx ng test --watch=false --include='src/app/approvals/**/*.spec.ts'`

Desde la raíz del proyecto; ambos comandos cubren solo U3.

## Qué cubren

- **BDD (`features/approvals.feature`, 31 escenarios)**: pendientes con título, etapa y documento (US3.1 · AC3.1.1); el paso de pendientes al historial (AC3.1.2); lista vacía (AC3.1.3) y documento no disponible (AC3.1.4); historial con decisión y fecha (US3.2 · AC3.2.1), historial vacío (AC3.2.2) e historial acotado con «ver más» (NFR4.2); el historial derivado del audit del motor; el error RFC 9457 de la API de aprobaciones (C1 · NFR4.4); las decisiones de puerta del motor y su deduplicación; el ámbito del espacio de trabajo de las pendientes; y, de la cuarta reparación: la paginación **sobre decisiones** (con un audit de 5 decisiones y 1200 entradas de ruido, el total es el número real y la página trae las más recientes), el valor de `Reopen` (`change` entra como rechazo; `jump` y `redo` no entran), las decisiones de `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED` (con su veredicto) y el **origen** de la fila (`intent` y `workspace`).
- **Unitarias (`src/app/approvals/**/*.spec.ts`, 53 pruebas)**: los adaptadores del modelo (`adaptApproval`, `adaptApprovalList`, `adaptApprovalHistory`), los estados de lista e historial, la ACL de datos (filtro de pendientes, paginación, RFC 9457), el estado de señales (carga, aislamiento de listas, SSE, «ver más»), el panel de pendientes, el panel de historial (decisión, fecha, aviso de tramo parcial, «ver más» y **el intent de origen debajo del título**) y la vista con su integración con el visor de U2.

## Cobertura

- Piso del equipo: 80 % de líneas para el código nuevo de la unidad. Build and Test lo comprueba sobre la suite completa del proyecto, no sobre este comando.
- El código nuevo del backend (historial durable, paginación sobre decisiones, filtro de reaperturas por valor y error RFC 9457) **no entra en la métrica de Karma**: no hay runner de pruebas para `server/` en este repositorio y el plan no permite añadir uno en este intento. Se verifica con los escenarios BDD sobre funciones puras y con la verificación en caliente.

## Mocking / datos

- `ApprovalsDataService` se sustituye por un doble en las pruebas de estado y de componentes.
- Aprobaciones pendientes de ejemplo: una con `documents: [{ path: 'aidlc/.../plan.md' }]` (con documento), una sin `documents` (estado «no disponible»).
- Historial de ejemplo: decisiones `approved` y `rejected` con `decidedAt`.
- SSE simulado: el estado se carga con `GET /api/approvals` y se refresca al recibir un evento.
- Backend (historial durable): el audit de ejemplo se construye con entradas `DECISION_RECORDED` (la pregunta) y `QUESTION_ANSWERED` (la respuesta), con la forma que devuelve `parseAudit`.
- Backend (error RFC 9457): `sendFailure` se llama con un doble de `res` que captura estado, cabeceras y cuerpo; `console.error` se sustituye durante la llamada para comprobar que el mensaje interno se registra en el log y no se filtra al cliente.
- Backend (cuarta reparación): el audit de ejemplo se monta con entradas `DECISION_RECORDED`, `QUESTION_ANSWERED`, `GATE_APPROVED`/`GATE_REJECTED` (con la columna `reopen`), `PLAN_APPROVAL_RECORDED` y `SUMMARY_CONFIRMATION_RECORDED`; el paso `un audit del motor con {int} decisiones resueltas y {int} entradas de ruido posteriores` genera el ruido del motor (`SENSOR_FIRED`) **después** de las decisiones, que es lo que hace discriminante la comprobación de la paginación sobre decisiones.

## Orden (custom)

1. BDD primero.
2. Prueba unitaria antes de cada componente.
3. BDD en verde + refactor.

## Verificación en caliente (reparación del loop-back 1)

El backend no tiene runner de pruebas; el historial durable y el error RFC 9457 se comprueban además contra el servidor real:

- `node server.js` con `PROJECT_ROOT` apuntando a la raíz del workspace (para que el audit leído sea el del intent activo).
- `GET /api/approvals/history?limit=100&offset=0` → decisiones resueltas con decisión, fecha, etapa y título.
- `GET /api/approvals/history?limit=3&offset=3` → el tramo siguiente; `total` no cambia.
- Fallo interno forzado con un *preload* de Node (`node --require <preload> server.js`) que parchea el módulo en memoria: la respuesta debe ser `application/problem+json` y no debe contener el mensaje interno.

## Verificación en caliente (reparación del loop-back 3)

La tercera reparación cierra el **alcance de los pendientes** y las **filas que escribió el motor**. Los comandos no cambian; cambian las comprobaciones:

- Árbol AI-DLC de prueba en el directorio temporal con **dos intents**, cada uno con una etapa en `[?]` en su `aidlc-state.md`, y `AIDLC_ROOT` apuntando a él: `GET /api/approvals` → **2 aprobaciones pendientes de 2 intents distintos**. Con el ámbito de un intent concreto (`listPending('<intent-activo>')`, el filtro que aplicaba el código anterior) el resultado es 1.
- `GET /api/approvals/history?limit=100&offset=0` (raíz AI-DLC del workspace) → **ninguna fila es una reapertura de etapa** (el audit las marca con el campo `Reopen`) y **ninguna aparece como «rechazada»** por ese motivo.
- `GET /api/approvals/history?limit=3&offset=0` y `?offset=3` → tramos distintos y `total` idéntico: la paginación sigue aplicando después de agregar.
- `GET /api/approvals`, `/api/activity`, `/api/overview`, `/api/notifications`, `/api/intent`, `/api/stage` → `200` con el mismo `Content-Type` que antes de la reparación.
- Fallo interno forzado (preload que parchea `server/approval-history.js` y `server/store.js` en memoria) → `GET /api/approvals/history` y `GET /api/approvals` responden `500 application/problem+json` sin filtrar el mensaje interno.

## Verificación en caliente (reparación del loop-back 4)

La cuarta reparación cambia **el contenido** del historial y el **coste** de servirlo. Los comandos no cambian; cambian las comprobaciones:

- `node server.js` con `AIDLC_ROOT` apuntando al registro de este proyecto (`…\AI-DLC-FR-MONITOR\aidlc`) y listening en `127.0.0.1:5600`.
- `GET /api/approvals/history?limit=100&offset=0` → la página trae hasta 100 decisiones **más recientes** y `total` es el **número real** de decisiones del audit completo (no el de una ventana de entradas de audit).
- **Latencia**: la primera petición (fría, con la lectura del audit entero) y las siguientes (con la caché de decisiones por intent ya poblada) se miden por separado; el presupuesto de NFR4.2 es **< 200 ms por petición**. Se mide con un cliente de baja sobrecarga (`curl.exe -s -o NUL -w "%{time_total}" …`): el cliente HTTP de PowerShell (`Invoke-WebRequest`) añade ~20 ms por petición y ~250 ms en la primera, y esa sobrecarga no es del servidor.
- Cada fila declara su `intent` y su `workspace`: se comprueba en el cuerpo de la respuesta.
- `GET /api/approvals/history?limit=3&offset=0` y `?offset=3` → tramos distintos y `total` idéntico.
- **Invalidación de la caché**: sobre un árbol AI-DLC de prueba en el directorio temporal, se escribe en el shard del audit mientras el servidor está en marcha y se comprueba que la siguiente petición devuelve el `total` nuevo (sin reiniciar el servidor).

