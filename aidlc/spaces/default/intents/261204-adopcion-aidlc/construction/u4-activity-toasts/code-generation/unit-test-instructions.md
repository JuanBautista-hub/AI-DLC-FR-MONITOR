# Unit Test Instructions — U4 (u4-activity-toasts)

## Frameworks

- **BDD**: Cucumber.js (`features/activity.feature`).
- **Unitarias**: TestBed (Karma/Jasmine).

## Comandos (scoped a esta unidad)

- BDD: `npx cucumber-js features/activity.feature`
- Unitarias: `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

Desde la raíz; solo cubren U4.

## Aserciones de presupuesto de latencia (NFR4.2)

Las dos aserciones de reloj de U4 viven en
`src/app/activity/activity-view/activity-view.component.spec.ts`, en bloques de
prueba propios para no contaminar las pruebas funcionales. Ambas miden con
`performance.now()` **en el runner real (Chrome Headless)**, que es el motor de
navegador del proyecto, y registran el tiempo medido en la salida del runner.

| Aserción | Qué mide | Arranque del reloj | Fin de la medición | Umbral |
|---|---|---|---|---|
| **T-SSE** (reflejo de un evento SSE < 1 s) | El tiempo hasta que el **DOM del feed** refleja el evento nuevo: el feed pasa de 1 a 2 elementos `[data-testid="activity-feed-event"]` | al emitir el evento por el `Subject` de eventos (mismo camino que el `EventSource` del backend, contrato C2) | cuando el DOM ya muestra el evento nuevo | **< 1000 ms** |
| **T-TOAST** (toast visible < 1 s) | El tiempo hasta que el toast está **montado y visible en el DOM**: `[data-testid="toast"]` presente, con el mensaje del evento y con caja de layout (`getClientRects()`) | al emitir el evento notable por el `Subject` de eventos | cuando el toast se ve en el overlay del CDK | **< 1000 ms** |

Detalles que hacen que las mediciones no puedan pasar en vacío:

- **T-SSE** comprueba además que el evento **efectivamente cambió el DOM** (el
  feed pasó de un evento a dos y el primero es el nuevo) y que el evento nuevo
  aparece en el feed.
- **T-TOAST** usa el `ToastService` **real** (no un doble), de modo que se mide
  el camino real de producción: evento SSE → `ToastService.show()` → overlay del
  CDK → toast en el DOM. El aserto comprueba que el toast **se ve**, no solo que
  la señal cambie. La prueba limpia el overlay del CDK al terminar, como hace
  `toast.service.spec.ts`.

Ningún umbral se relaja: si una aserción no pasa, se investiga el componente o
el servicio, nunca se sube el límite de 1000 ms.

Salida esperada del runner (una línea por aserción):

```
[NFR4.2 · T-SSE reflejo de un evento SSE en el feed] 0.10 ms (presupuesto < 1000 ms)
[NFR4.2 · T-TOAST toast visible] 10.20 ms (presupuesto < 1000 ms)
```

Notas de medición:

- **Resolución del reloj**: en Chrome Headless `performance.now()` está
  cuantizado a 0,1 ms, así que T-SSE se mueve en pasos de 0,1 ms (0,10–0,50 ms
  observados). Un umbral de prueba por debajo de 0,1 ms no puede fallar por
  reloj: para la prueba de sensibilidad hay que bajar de 0,05 ms.
- **Prueba de sensibilidad (Red)**: para comprobar que el aserto de reloj no es
  vacío, se bajan temporalmente los umbrales por debajo del tiempo medido
  (`0,05 ms` para T-SSE y `5 ms` para T-TOAST) y las dos aserciones fallan
  **solo** por el reloj (`Expected 0.2999… to be less than 0.05` y
  `Expected 17.2999… to be less than 5`). Los umbrales entregados son 1000 ms en
  ambos casos y ese experimento se revierte siempre.

## Comandos de la reparación (backend)

El repositorio no tiene runner de pruebas para `server/` y este intento no añade
uno. El backend nuevo (`GET /api/activity` y el formato RFC 9457) se verifica en
caliente:

```
# 1. Arrancar el servidor apuntando al aidlc/ de este workspace
$env:AIDLC_ROOT = "<repo>\aidlc"; node server.js

# 2. Comprobaciones (127.0.0.1:5600)
GET /api/activity                                          -> 200 application/json (lista de ActivityEventView)
GET /api/activity  (Origin: http://evil.example.com)       -> 403 application/problem+json
GET /api/approvals, /api/approvals/history (Origin ajeno)  -> 403 application/problem+json
GET /api/file?path=../../package.json                      -> 400 application/json (formato legado)
```

El 400 de `/api/file` conserva el cuerpo `{ error: string }` a propósito: el
visor clásico lee ese campo para construir su mensaje (hallazgo R-06 de la
revisión 02). La API nueva/reconciliada es la que responde en RFC 9457.

## Cobertura

- Piso del equipo: 80% de líneas para código nuevo (Build and Test sobre la suite completa).
- Comando: `npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`
- Resultado de esta ejecución: 53 pruebas exitosas; el informe combinado del
  bundle scoped mostró 65,65 % de líneas (239/364). La medición por archivos
  nuevos queda para Build and Test, que es el gate que verifica el piso de 80 %.
- Informe generado por Karma: `coverage/` (salida local no versionada).
- El código de `server/` no lo cubre Karma: se cubre con aserciones BDD sobre las
  funciones puras (`toActivityEvents`, `problemBody`) y con la verificación en caliente.

## Mocking / datos

- Servicios de U1 mockeados con eventos (actor, hora, nivel).
- SSE simulado emitiendo eventos.
- El audit del backend se construye en los pasos BDD con la forma de `parseAudit`
  (`time`, `event`, `fields.Stage`, `fields.Agent`).
- En las aserciones de latencia el doble del `ActivityDataService` devuelve el
  feed de forma síncrona (`of(feed())`): el reloj mide la reacción de la vista al
  evento, no la latencia de la API (el presupuesto de la API, < 200 ms, es otro
  objetivo). En T-TOAST no se dobla el `ToastService`.

## Orden (custom)

1. BDD primero.
2. Prueba unitaria antes de cada componente.
3. BDD en verde + refactor.
