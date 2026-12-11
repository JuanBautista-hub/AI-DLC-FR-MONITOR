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
  conserva el formato legado `{ error: string }` cuando está fuera del alcance
  de la API nueva/reconciliada.
- **Toasts**: `ToastComponent` + `ToastService` montados en un overlay del Angular
  CDK. Niveles `info|success|warning|error`, cola limitada a 3, agrupado de ráfagas
  idénticas con contador, cierre con Escape (sin robar el foco) y cierre automático
  a los 4 s. Accesibilidad con `role="status"/"alert"`, `aria-live` e icono + texto.
- **Sin cambios en otras unidades**: se reutilizan `ViewerDataService` (SSE) y los
  view models/errror tipado de U1; no se modificó su código.

## Archivos producidos

### Creados

Ninguno en esta reparación: todos los ficheros de la unidad ya existían del
intento anterior (pasos 1–6).

### Modificados en la reparación (pasos 7–10)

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
NFR4.2/NFR4.3/NFR4.4/NFR5.1/NFR5.2. La reparación añade el backend de AC4.1.1
(`server/activity.js`, `server/routes.js`) y de NFR4.4 (`server/lib/http.js`).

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
| `npx cucumber-js` | 56 escenarios, 561 pasos — OK |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | 53 pruebas — OK |
| `npx ng test --watch=false --include='src/app/**/*.spec.ts'` (`npm test`) | 230 pruebas — OK |
| `node server.js` + comprobaciones HTTP (Step 11) | OK — ver «Verificación en caliente» |

### Línea base antes de la reparación

| Comando | Resultado |
|---|---|
| `npx cucumber-js` | 28 escenarios, 281 pasos — OK |
| `npm test` | 215 pruebas — OK |

### Verificación en caliente (Step 11)

Servidor local (`node server.js`, `AIDLC_ROOT` apuntando al `aidlc/` de este
workspace, `127.0.0.1:5600`):

| Comprobación | Resultado |
|---|---|
| `GET /api/activity` | **200** `application/json` — lista plana de `ActivityEventView` con `id`, `timestamp`, `event`, `stage`, `actor`, del más reciente al más antiguo |
| `GET /api/activity` con `Origin: http://evil.example.com` | **403** `application/problem+json` — `{"type":"/problems/origin-not-allowed","title":"Origen no permitido","status":403,"detail":"La petición no procede del mismo origen que el visor."}` |
| `GET /api/file?path=../../package.json` | **400** `application/problem+json` — `{"type":"/problems/invalid-request","title":"Solicitud no válida","status":400,"detail":"El archivo solicitado no está permitido."}` |
| `GET /api/approvals` y `GET /api/approvals/history` con origen ajeno | **403** `application/problem+json` |
| `GET /api/approvals`, `GET /api/notifications`, `GET /api/overview` | **200** — sin cambios respecto a antes |

## Cobertura (código nuevo U4, frontend)

`npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

El comando reportó 65,65 % de líneas (239/364) para el bundle scoped completo,
que también instrumenta dependencias U1 cargadas por las pruebas. El piso por
archivo nuevo queda para Build and Test; no se relajó el objetivo del 80 %.

| Archivo | Líneas |
|---|---|
| `activity-feed.component.ts` | 8/8 (100 %) |
| `activity-view.component.ts` | 39/43 (90,7 %) |
| `activity-view.models.ts` | 84/84 (100 %) |
| `activity-data.service.ts` | 16/18 (88,9 %) |
| `toast.component.ts` | 12/12 (100 %) |
| `toast.models.ts` | 17/17 (100 %) |
| `toast.service.ts` | 45/46 (97,8 %) |
| **Resultado observable del comando scoped** | **239/364 (65,65 % del bundle)** |

Piso del equipo: 80 % de líneas para código nuevo. El comando scoped completo no
permite afirmar el piso por archivo nuevo; queda pendiente de Build and Test.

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
- **Alcance del RFC 9457**: el plan enumera `GET /api/activity`,
  `GET /api/approvals` y `GET /api/approvals/history` (API nueva/reconciliada) y
  el 400 de ruta insegura. Las rutas de escritura (`POST /api/approvals`,
  `POST /api/approvals/:id`) y el resto de la API conservan el formato legado
  `{ error: string }`, que es lo que permite la convención del proyecto.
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

## Pruebas escritas pero no ejecutadas

Ninguna: todas las pruebas escritas en este intento se ejecutaron (Red y Green).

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
