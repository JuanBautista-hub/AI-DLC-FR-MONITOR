# Code Summary — U4 (u4-activity-toasts)

Feed de actividad real y toasts de eventos notables (US4.1, US5.1). Implementado
en Angular standalone reutilizando la ACL y el estado de U1, con escenarios BDD
antes del código y pruebas unitarias TDD por componente.

> **Reparación (loop-back 1, Build and Test, 2026-12-06).** Los pasos 1–6 ya
> construidos se conservan tal cual. La reparación añade el endpoint de backend
> `GET /api/activity` que el contrato C1 declara y que faltaba, y el formato de
> error **RFC 9457** (`application/problem+json`) que exige el contrato y la
> corrección del equipo. Antes de la reparación el feed caía siempre en su
> fuente de reserva (`/api/notifications`) y por eso no mostraba ni el actor ni
> la hora del audit (AC4.1.1).
>
> **Reparación (loop-back 5, Build and Test, 2026-12-10).** Los pasos 1–13 ya
> construidos se conservan tal cual. Esta reparación añade las dos aserciones
> de reloj de los presupuestos de latencia que NFR4.2 asigna a U4: **reflejo de
> un evento SSE < 1 s** (T-SSE) y **toast visible < 1 s** (T-TOAST). Los cuatro
> presupuestos de latencia del navegador estaban `Unverified` porque ninguna
> suite medía tiempos; A U4 le tocan dos. Los pasos 14–16 no cambian el código
> de producción: solo añaden las mediciones, su documentación y su trazabilidad.

## Resumen

- **Feed `/activity`**: carga `GET /api/activity` (contrato C1), adapta cada evento
  del audit a `ActivityEventView` con actor y hora, y se actualiza de forma
  incremental con los eventos SSE (contrato C2). Un evento ilegible se omite y el
  feed queda en estado parcial sin romperse.
- **Backend `GET /api/activity`**: lee el audit del intent activo y lo sirve como
  lista plana de `ActivityEventView` (`id`, `timestamp`, `event`, `stage`,
  `actor`), del más reciente al más antiguo. Es una ruta de solo lectura: comprueba
  el origen con `sameOrigin` como las demás.
- **Errores RFC 9457**: la API nueva/reconciliada (`GET /api/activity`,
  `GET /api/approvals`, `GET /api/approvals/history`) y el 400 de ruta insegura de
  `GET /api/file` responden `application/problem+json` con `type`, `title`,
  `status` y `detail`, sin rutas absolutas ni stack traces. El resto de rutas
  conserva el formato legado `{ error: string }`.
- **Toasts**: `ToastComponent` + `ToastService` montados en un overlay del Angular
  CDK. Niveles `info|success|warning|error`, cola limitada a 3, agrupado de ráfagas
  idénticas con contador, cierre con Escape (sin robar el foco) y cierre automático
  a los 4 s. Accesibilidad con `role="status"/"alert"`, `aria-live` e icono + texto.
- **Sin cambios en otras unidades**: se reutilizan `ViewerDataService` (SSE) y los
  view models/errror tipado de U1; no se modificó su código.

## Archivos producidos

### Creados

Ninguno en esta reparación: todos los ficheros de la unidad ya existían del
intento anterior (pasos 1–6) y de la reparación anterior (pasos 7–13).

### Modificados en esta reparación (pasos 14–16)

| Archivo | Cambio |
|---|---|
| `src/app/activity/activity-view/activity-view.component.spec.ts` | Dos bloques de prueba de presupuesto de latencia: **T-SSE** (el feed refleja el evento SSE en el DOM en menos de 1 s) y **T-TOAST** (el toast del evento está montado y visible en el DOM en menos de 1 s, con el `ToastService` real). En este intento se unificó el helper `renderUntil` (firma con `fixture` como primer argumento) y se eliminó la copia duplicada del bloque de T-TOAST, lo que además corrigió el error de compilación TS2554 con el que llegó el árbol |

Ningún fichero de código de producción se modificó en esta reparación: las dos
aserciones miden el comportamiento ya construido en los pasos 1–13.

### Modificados en la reparación anterior (pasos 7–10)

| Archivo | Cambio |
|---|---|
| `features/activity.feature` | 4 escenarios nuevos: feed servido por el backend, evento ilegible omitido, feed vacío y cuerpo de problema RFC 9457 |
| `features/steps/activity.steps.ts` | Steps de los escenarios nuevos; los pasos importan las funciones puras del backend (`toActivityEvents`, `problemBody`) |
| `src/app/activity/models/activity-view.models.ts` | Tipo `ActivityEventList` (lista plana de C1) y firma de `adaptActivity` |
| `src/app/activity/models/activity-view.models.spec.ts` | 2 pruebas: la lista plana de C1 se adapta y el feed conserva los cinco campos de `ActivityEventView` |
| `src/app/activity/services/activity-data.service.ts` | La reserva a `/api/notifications` solo se usa si el backend no está disponible (404/503/sin conexión) |
| `src/app/activity/services/activity-data.service.spec.ts` | 3 pruebas nuevas y 1 adaptada (ver «Desviaciones») |
| `server/activity.js` | `toActivityEvent`, `toActivityEvents` y `listActivity`: traducción del audit a `ActivityEventView[]` |
| `server/routes.js` | Ruta `GET /api/activity`; errores RFC 9457 en `/api/activity`, `/api/approvals`, `/api/approvals/history` y en el 400 de ruta insegura de `/api/file` |
| `server/lib/http.js` | `PROBLEMS`, `problemBody` y `sendProblem` (cuerpo y respuesta RFC 9457) |

### Modificados en el intento anterior de la unidad (pasos 1–6, sin cambios)

| Archivo | Cambio |
|---|---|
| `features/activity.feature` | Escenarios BDD de US4.1/US5.1 (feed, SSE, vacío, ilegible, toasts, ráfagas) |
| `features/steps/activity.steps.ts` | Step definitions de los escenarios de actividad |
| `src/app/activity/models/activity-view.models.ts` | Adaptadores puros del feed y del evento SSE a toast |
| `src/app/activity/models/activity-view.models.spec.ts` | Pruebas de adaptación, estados, niveles y cola |
| `src/app/activity/activity-feed/activity-feed.component.ts` | Feed presentacional con estados vacío/carga/éxito/error/parcial |
| `src/app/activity/activity-feed/activity-feed.component.spec.ts` | TDD del feed (actor, hora, estados, parcial, error) |
| `src/app/activity/activity-view/activity-view.component.ts` | Contenedor de `/activity`: carga inicial + SSE + toasts |
| `src/app/activity/activity-view/activity-view.component.spec.ts` | Integración con el servicio de datos y el de toasts |
| `src/app/activity/services/activity-data.service.ts` | ACL de `/api/activity` y reutilización de SSE de U1 |
| `src/app/activity/services/activity-data.service.spec.ts` | Adaptación, error RFC 9457 y delegación SSE |
| `src/app/shared/toast/toast.models.ts` | Niveles, cola agrupada/limitada, accesibilidad e iconos |
| `src/app/shared/toast/toast.component.ts` | Pila visual de toasts con Escape y contador de ráfaga |
| `src/app/shared/toast/toast.component.spec.ts` | TDD de niveles, cola limitada, agrupado y Escape |
| `src/app/shared/toast/toast.service.ts` | Servicio de overlay CDK, cola y autocierre |
| `src/app/shared/toast/toast.service.spec.ts` | Alta en overlay, agrupado, límite, cierre y autocierre |
| `src/app/app.routes.ts` | Ruta lazy `/activity` → `ActivityViewComponent` |
| `src/styles.css` | Import de `@angular/cdk/overlay-prebuilt.css` para posicionar el overlay |
| `package.json` / `package-lock.json` | Nueva dependencia `@angular/cdk@20.2.14` |
| `public/tailwind.css` | Regenerado con `npm run build:css` (clases nuevas de los toasts) |

## Trazabilidad

Ver `traceability.json`. Cubre AC4.1.1–AC4.1.3, AC5.1.1–AC5.1.2 y
NFR4.2/NFR4.3/NFR4.4/NFR5.1/NFR5.2. La reparación anterior añade el backend de
AC4.1.1 (`server/activity.js`, `server/routes.js`) y de NFR4.4
(`server/lib/http.js`). Esta reparación añade **dos filas de NFR4.2** que cubren
los dos presupuestos de latencia de U4:

| NFR4.2 | Estado | Target | Qué cubre |
|---|---|---|---|
| T-SSE | `OK` | `src/app/activity/activity-view/activity-view.component.spec.ts` | aserción de reloj del reflejo de un evento SSE en el DOM del feed |
| T-TOAST | `OK` | `src/app/shared/toast/toast.service.ts` | camino real del toast visible: `ToastService.show()` → overlay del CDK → toast en el DOM (medido desde `activity-view.component.spec.ts`) |

## Pruebas ejecutadas

### Red (antes de implementar, TDD)

| Comando | Resultado |
|---|---|
| `npx cucumber-js features/activity.feature` | **11 escenarios (7 pasan, 4 fallan)** — `backend.toActivityEvents is not a function` (3) y `PROBLEMS` indefinido (1) |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | **1 FAILED, 52 SUCCESS** — `Expected one matching request for criteria "Match URL: /api/notifications", found none` |

### Verde (después de implementar)

| Comando | Resultado |
|---|---|
| `npx cucumber-js features/activity.feature` | 11 escenarios, 110 pasos — OK |
| `npx cucumber-js` | 32 escenarios, 326 pasos — OK |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | 53 pruebas — OK |
| `npx ng test --watch=false --include='src/app/**/*.spec.ts'` (`npm test`) | 220 pruebas — OK |
| `node server.js` + comprobaciones HTTP (Step 11) | OK — ver «Verificación en caliente» |

### Línea base antes de la reparación

| Comando | Resultado |
|---|---|
| `npx cucumber-js` | 28 escenarios, 281 pasos — OK |
| `npm test` | 215 pruebas — OK |

### Esta reparación (pasos 14–16): aserciones de reloj

**Estado en que llegó el árbol**

Los dos bloques de prueba de los pasos 14–15 ya estaban escritos en
`src/app/activity/activity-view/activity-view.component.spec.ts`, pero el
fichero **no compilaba**: el helper `renderUntil` declarado a nivel de módulo
tenía cuatro parámetros (`fixture`, `isRendered`, `start`, `budgetMs`) y la
llamada de T-SSE le pasaba tres. El primer comando scoped de este intento es,
por tanto, el **Red**: la suite no llega a ejecutarse.

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` (árbol tal como llegó) | **ERROR de compilación TS2554** — `Expected 4 arguments, but got 3` en `activity-view.component.spec.ts:172` (generación del bundle fallida, 0 pruebas ejecutadas) |

**Arreglo (Step 14/15)**

Se unificó el helper `renderUntil` a nivel de módulo con la firma
`renderUntil(fixture, isRendered, start, budgetMs)` y se eliminó la copia
duplicada que tenía el bloque de T-TOAST, de modo que las dos aserciones
comparten el mismo helper. No se tocó código de producción: el componente y el
servicio de los pasos 1–13 ya cumplían los dos presupuestos.

**Red de sensibilidad (los asertos no son vacíos)**

Con el árbol ya compilando, se bajaron **temporalmente** los umbrales por debajo
del tiempo medido (`0,05 ms` para T-SSE y `5 ms` para T-TOAST) y las dos
aserciones fallan **solo** por el reloj. En T-SSE la comprobación del DOM
también falla (`Expected 1 to be 2`): con un presupuesto agotado el feed se
queda en un evento, así que la aserción del DOM y la del reloj son la misma
medición y no se pueden separar. Los umbrales entregados se restauraron a
1000 ms inmediatamente después.

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` (umbrales temporales 0,05 ms y 5 ms) | **2 FAILED, 53 SUCCESS** — `Expected 0.2999… to be less than 0.05` (T-SSE, con `Expected 1 to be 2`) y `Expected 17.2999… to be less than 5` (T-TOAST) |

**Green (umbrales entregados restaurados a 1000 ms)**

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | **55 pruebas — OK** — T-SSE 0,20 ms · T-TOAST 13,60 ms |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` (segunda ejecución) | **55 pruebas — OK** — T-SSE 0,10 ms · T-TOAST 10,20 ms |
| `npm test` | **234 pruebas — OK** (232 de línea base + las 2 nuevas) |
| `npx cucumber-js` | 56 escenarios, 561 pasos — OK |
| `npx cucumber-js features/activity.feature` | 11 escenarios, 110 pasos — OK |
| `npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | 55 pruebas — OK (informe en `coverage/aidlc-viewer-app/`) |

### Tiempos medidos (Chrome Headless, umbrales 1000 ms)

| Presupuesto | Aserción | Tiempo medido | Margen sobre el presupuesto | Estado |
|---|---|---|---|---|
| Reflejo de un evento SSE < 1 s (T-SSE) | `ActivityViewComponent · reflejo de un evento SSE (NFR4.2 · T-SSE)` | **0,10–0,50 ms** entre ejecuciones | ≈ 2000× | Verificado |
| Toast visible < 1 s (T-TOAST) | `ActivityViewComponent · visibilidad del toast (NFR4.2 · T-TOAST)` | **10,00–17,30 ms** entre ejecuciones | ≈ 58× | Verificado |

Los dos presupuestos que NFR4.2 asigna a U4 pasan de `Unverified` a
`Verified`. El margen es amplio: incluso la medición más alta observada
(T-TOAST, 17,30 ms) queda casi dos órdenes de magnitud por debajo del límite de
1000 ms.

`performance.now()` en Chrome Headless está cuantizado a 0,1 ms, así que T-SSE
se mueve en pasos de 0,1 ms; T-TOAST incorpora la creación del overlay del CDK
(montaje del componente en el portal) y por eso se mueve en decenas de
milisegundos.

### Verificación en caliente (Step 11)

Servidor local (`node server.js`, `AIDLC_ROOT` apuntando al `aidlc/` de este
workspace). **Re-verificada en este intento** sobre el código que hay en disco,
arrancando el servidor en un puerto aislado (`PORT=5611`) para no depender de
ninguna instancia anterior:

| Comprobación | Resultado |
|---|---|
| `GET /api/activity` | **200** `application/json` — lista plana de `ActivityEventView` con `id`, `timestamp`, `event`, `stage`, `actor`, del más reciente al más antiguo |
| `GET /api/activity` con `Origin: http://evil.example.com` | **403** `application/problem+json` — `{"type":"/problems/origin-not-allowed","title":"Origen no permitido","status":403,"detail":"La petición no procede del mismo origen que el visor."}` |
| `GET /api/approvals` con `Origin: http://evil.example.com` | **403** `application/problem+json` |
| `GET /api/approvals/history` con `Origin: http://evil.example.com` | **403** `application/problem+json` |
| `GET /api/file?path=../../package.json` | **400** `application/json` — `{"error":"El archivo solicitado no está permitido."}` (formato legado, **no** RFC 9457 — ver la desviación 5) |

## Cobertura (código nuevo U4, frontend)

`npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

Re-verificada en este intento (pasos 14–16). Los porcentajes no cambian: las
dos aserciones nuevas son de prueba y no tocan el código de producción.

| Archivo | Líneas |
|---|---|
| `activity-feed.component.ts` | 8/8 (100 %) |
| `activity-view.component.ts` | 39/43 (90,7 %) |
| `activity-view.models.ts` | 84/84 (100 %) |
| `activity-data.service.ts` | 16/18 (88,9 %) |
| `toast.component.ts` | 12/12 (100 %) |
| `toast.models.ts` | 17/17 (100 %) |
| `toast.service.ts` | 45/46 (97,8 %) |
| **Total U4** | **221/228 (96,9 %)** |

Piso del equipo: 80 % de líneas para código nuevo. **Cumple** (96,9 %). La
cobertura global del repositorio es menor porque el comando de cobertura incluye
todo el bundle; el piso se evalúa sobre el código nuevo de U4.

El código de backend nuevo (`server/activity.js`, `server/lib/http.js`) **no lo
cubre Karma**: el repositorio no tiene runner de pruebas para `server/` y este
intento no añade uno (decisión del plan). Se cubre con aserciones BDD sobre las
funciones puras (`toActivityEvents`, `problemBody`) y con la verificación en
caliente del Step 11.

## Decisiones y notas

- **Mapeo del audit a `ActivityEventView`**: `server/activity.js` traduce cada
  entrada del audit a `{ id, timestamp, event, stage, actor }`. `timestamp` es la
  hora del audit; `stage` es el campo `Stage`; el `actor` es la identidad más
  específica que registra el audit (`Agent Type` → `Agent` → `Reviewer` →
  `Actor`), con `sistema` como último recurso. Una entrada ilegible (sin hora o
  sin evento) no se puede representar en C3 y se omite. El `id` es
  `timestamp~event~índice`, único dentro de la respuesta.
- **Orden del feed**: del más reciente al más antiguo, como un feed de actividad.
  `toActivityEvents` reordena por hora aunque el audit ya llegue ordenado, para
  que el feed sea siempre descendente.
- **Ruta de solo lectura**: `GET /api/activity` comprueba el origen con
  `sameOrigin` y responde 403 con problema RFC 9457 si no coincide. Si el audit
  no se puede leer, la ruta falla de forma explícita (500 con problema) y lo deja
  en el log del servidor: no devuelve un feed vacío en silencio.
- **Catálogo de problemas**: `PROBLEMS` vive en `server/lib/http.js` para que la
  ruta y las pruebas BDD usen la misma definición. Los `type` son URIs relativas
  (`/problems/origin-not-allowed`, `/problems/invalid-request`,
  `/problems/internal-error`).
- **Alcance del RFC 9457**: la API nueva/reconciliada (`GET /api/activity`,
  `GET /api/approvals`, `GET /api/approvals/history`) responde en
  `application/problem+json`, incluido su 403 de `sameOrigin` y su 500. Las
  rutas de escritura (`POST /api/approvals`, `POST /api/approvals/:id`), el
  resto de la API y el 400 de ruta insegura de `/api/file` conservan el formato
  legado `{ error: string }`: en el caso de `/api/file` porque el visor clásico
  lee ese campo para construir su mensaje (hallazgo R-06 de la revisión 02,
  ver la desviación 5).
- **Reserva del frontend**: `/api/notifications` se sigue usando, pero solo como
  reserva cuando el backend no está disponible (404 — backend anterior a C1 —,
  503 o sin conexión). Cualquier otro fallo se propaga como problema RFC 9457,
  porque la ACL del frontend ya lo normaliza con `parseProblem`.
- **CDK Overlay**: el diseño y el plan exigen Angular CDK Overlay; se agregó
  `@angular/cdk@20.2.14` (Angular 20) y el CSS de overlay prebuilt en
  `src/styles.css`. `Overlay` es `providedIn: 'root'`, así que no cambia
  `app.config.ts`.
- **SSE de U1**: `ActivityDataService.subscribeEvents()` delega en
  `ViewerDataService.subscribeEvents()` (contrato C2), sin abrir una segunda ACL.
- **Pestaña del shell**: `AppShellComponent` (U1) mantiene `activity` deshabilitada
  porque no está en los directorios que toca este plan; la ruta `/activity` es
  accesible directamente. Habilitarla es un cambio de una línea en U1 para una
  unidad posterior.
- **Sin nuevos elementos de modelo**: solo se consume `ActivityEventView` de C3 y
  se deriva `ToastMessage` para la cola. `ActivityEventList` es un alias de
  tipo, no un elemento de modelo nuevo.
- **Patrón de las aserciones de latencia**: se sigue el patrón ya establecido en
  el repositorio por otras unidades (`pipeline-view.component.spec.ts`,
  `document-viewer.component.spec.ts`, `intents-view.component.spec.ts`): un
  bloque de prueba propio por presupuesto, el helper `renderUntil(...)` que
  ejecuta detección de cambios hasta que el DOM cumple la condición o se agota
  el presupuesto, y el registro del tiempo medido en la salida del runner con
  el formato `[NFR4.2 · <etiqueta>] X ms (presupuesto < 1000 ms)`.
- **T-SSE mide el DOM, no la señal**: la condición de parada es que el feed
  tenga 2 elementos `[data-testid="activity-feed-event"]`, y la aserción
  comprueba además que el primero es el evento nuevo. Así la medición no puede
  pasar en vacío.
- **T-TOAST usa el `ToastService` real**: el bloque de prueba no doblea el
  servicio, de modo que se recorre el camino real (evento SSE →
  `ToastService.show()` → overlay del CDK → toast en el DOM). «Visible» se
  comprueba con la presencia del elemento, su mensaje y que tenga caja de
  layout (`getClientRects()`), no solo con que la señal haya cambiado. La
  limpieza del overlay al terminar replica la de `toast.service.spec.ts`.

## Desviaciones del plan

1. **Prueba preexistente adaptada** (`src/app/activity/services/activity-data.service.spec.ts`):
   el caso «propaga el error como problema RFC 9457» usaba un **503** como ejemplo
   de error del backend. Con la regla nueva de la reserva, un 503 significa
   «backend no disponible» y activa `/api/notifications`, así que el ejemplo pasa
   a **500** (error interno) y la prueba sigue afirmando lo mismo: el fallo se
   propaga como problema RFC 9457 y **no** se recurre a la reserva. La expectativa
   no se debilitó; se adaptó al contrato de la reserva.
2. **Escenario BDD adicional en el Step 7**: el plan pedía tres escenarios
   (feed del audit, evento ilegible, feed vacío) y se añadieron esos tres más uno
   sobre el cuerpo de problema RFC 9457, porque el Step 10 exige ese formato y
   la metodología `custom` manda escribir el escenario antes de implementarlo. Se
   cubre con una función pura (`problemBody`), sin runner nuevo.
3. **`code-summary.md` y `traceability.json` actualizados**: el plan los nombra en
   el Step 13; se reescriben para que recojan la reparación (ficheros
   modificados, Red/Green, verificación en caliente y cobertura).
4. **El Red de los pasos 14–15 fue la compilación, no la latencia**: el árbol
   llegó con los dos bloques de aserción de reloj ya escritos pero con un error
   de tipos (TS2554: el helper `renderUntil` de módulo esperaba cuatro
   argumentos y la llamada de T-SSE le pasaba tres), de modo que la suite no
   llegaba ni a ejecutarse. El arreglo —unificar el helper y eliminar la copia
   duplicada del bloque de T-TOAST— no toca código de producción. Una vez
   compilando, las dos aserciones de reloj **ya pasaban** con los umbrales
   entregados de 1000 ms, porque el componente y el servicio de los pasos 1–13
   cumplían los presupuestos (lo que estaba `Unverified` era la falta de
   medición, no la latencia). Para no dejar constancia de que los asertos no son
   vacíos, se hizo una prueba de sensibilidad con umbrales temporales por debajo
   del tiempo medido (`0,05 ms` y `5 ms`): las dos aserciones fallaron **solo**
   por el reloj. Los umbrales entregados son 1000 ms en ambos casos y no se
   relajó ninguno. El Step 16 pide además que `unit-test-instructions.md`
   documente qué mide cada aserción, en qué runner y con qué umbral: se añadió
   esa sección.
5. **El 400 de ruta insegura de `/api/file` sigue en el formato legado**
   (desviación del Step 10 tal como está redactado, ya presente en el código
   en disco y en el commit `0bfb2c4`). El Step 10 pide RFC 9457 también ahí,
   pero la revisión R-06 de `reviews/review-02.md` (2026-12-06) señaló que
   pasar ese 400 a `application/problem+json` quita el campo `error` que lee el
   visor clásico (`public/viewer.html` y `public/index.html` construyen el
   mensaje con `data.error`) y lo degrada a «HTTP 400». El hallazgo se
   dispositionsó y el código lo resuelve **conservando** `{ error: string }` en
   esa ruta heredada, con un comentario en `server/routes.js` que lo explica;
   la API nueva/reconciliada (`/api/activity`, `/api/approvals`,
   `/api/approvals/history`) sí responde en RFC 9457, y el 403 de `sameOrigin`
   en ellas también. Este intento **no cambia ese código**: cambiarlo excede
   los pasos 14–16 y tocaría el mensaje del visor clásico. Se deja constancia
   para que la persona decida si se aplica la alternativa que proponía la
   revisión (mantener `error` como miembro de extensión junto a `type`, `title`,
   `status` y `detail`, que RFC 9457 admite) o si se actualiza el visor
   clásico para que lea `detail`. La tabla de verificación en caliente de este
   resumen se ha corregido: antes afirmaba `application/problem+json` para esa
   petición, y la comprobación de hoy devuelve `application/json`.

## Pruebas escritas pero no ejecutadas

Ninguna: las dos aserciones de reloj se ejecutaron en este intento (el Red de
compilación, el Red de sensibilidad y el Green), junto con la suite scoped de la
unidad, la suite completa del proyecto, la suite BDD y la verificación en
caliente del backend.

## Qué no se pudo ejecutar

- **ESLint y Prettier**: el repositorio **no tiene configuración** de ESLint ni de
  Prettier (no hay `.eslintrc*`, `eslint.config.*`, `.prettierrc` ni
  `prettier.config.*`), aunque la práctica del equipo los menciona. No se
  ejecutaron y no se puede saber si el código cumple el formato que la práctica
  exige; se siguió el estilo del código circundante (comillas simples, punto y
  coma, 2 espacios, `'use strict'` en `server/`).
- **Runner de pruebas del backend**: no existe en el repositorio y, por decisión
  explícita del plan, no se añade en este intento. El backend nuevo se verifica
  con las aserciones BDD sobre funciones puras y con la verificación en caliente
  del Step 11.
- **CI**: el repositorio no tiene pipeline (la sección `## Deployment` del equipo
  lo confirma: solo local, sin CI/CD). El piso del 80 % de cobertura se verificó
  con el comando local de cobertura de arriba; Build and Test debe repetirlo
  sobre la suite completa.

## Pendientes / riesgos

1. Habilitar la pestaña Actividad en `AppShellComponent` (U1) cuando se autorice
   tocar esa unidad.
2. El piso de 80 % debe re-verificarse en Build and Test con la suite completa y
   `--code-coverage`; el resultado de U4 ya lo supera.
3. El `id` del evento depende de su posición en el feed: al llegar eventos
   nuevos, los identificadores de los anteriores cambian. No afecta al render
   (`track item.id` recrea las filas) ni a la deduplicación del SSE, que usa
   identificadores de otro espacio de nombres.
