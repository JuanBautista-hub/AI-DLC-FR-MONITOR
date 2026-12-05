# Code Summary — U4 (u4-activity-toasts)

Feed de actividad real y toasts de eventos notables (US4.1, US5.1). Implementado
en Angular standalone reutilizando la ACL y el estado de U1, con escenarios BDD
antes del código y pruebas unitarias TDD por componente.

## Resumen

- **Feed `/activity`**: carga `GET /api/activity` (contrato C1), adapta cada evento
  del audit a `ActivityEventView` con actor y hora, y se actualiza de forma
  incremental con los eventos SSE (contrato C2). Un evento ilegible se omite y el
  feed queda en estado parcial sin romperse.
- **Toasts**: `ToastComponent` + `ToastService` montados en un overlay del Angular
  CDK. Niveles `info|success|warning|error`, cola limitada a 3, agrupado de ráfagas
  idénticas con contador, cierre con Escape (sin robar el foco) y cierre automático
  a los 4 s. Accesibilidad con `role="status"/"alert"`, `aria-live` e icono + texto.
- **Sin cambios en otras unidades**: se reutilizan `ViewerDataService` (SSE) y los
  view models/errror tipado de U1; no se modificó su código.

## Archivos producidos

### Creados

| Archivo | Propósito |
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

### Modificados

| Archivo | Cambio |
|---|---|
| `src/app/app.routes.ts` | Ruta lazy `/activity` → `ActivityViewComponent` |
| `src/styles.css` | Import de `@angular/cdk/overlay-prebuilt.css` para posicionar el overlay |
| `package.json` / `package-lock.json` | Nueva dependencia `@angular/cdk@20.2.14` |
| `public/tailwind.css` | Regenerado con `npm run build:css` (clases nuevas de los toasts) |

## Trazabilidad

Ver `traceability.json`. Cubre AC4.1.1–AC4.1.3, AC5.1.1–AC5.1.2 y
NFR4.2/NFR4.3/NFR4.4/NFR5.1/NFR5.2.

## Pruebas ejecutadas

| Comando | Resultado |
|---|---|
| `npx cucumber-js features/activity.feature` | 7 escenarios, 58 pasos — OK |
| `npx cucumber-js` | 21 escenarios, 183 pasos — OK |
| `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'` | 48 pruebas — OK |
| `npx ng test --watch=false --include='src/app/**/*.spec.ts'` | 169 pruebas — OK |
| `npm run build:css` | OK |
| `npm run build:app` | OK (solo avisos preexistentes de `index.html` por rutas absolutas `/vendor/...` y `/tailwind.css`) |

## Cobertura (código nuevo U4)

`npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

| Archivo | Líneas |
|---|---|
| `activity-feed.component.ts` | 8/8 (100 %) |
| `activity-view.component.ts` | 39/43 (90,7 %) |
| `activity-view.models.ts` | 84/84 (100 %) |
| `activity-data.service.ts` | 14/16 (87,5 %) |
| `toast.component.ts` | 12/12 (100 %) |
| `toast.models.ts` | 17/17 (100 %) |
| `toast.service.ts` | 45/46 (97,8 %) |
| **Total U4** | **219/226 (96,9 %)** |

Piso del equipo: 80 % de líneas para código nuevo. **Cumple** (96,9 %). La
cobertura global del repositorio es menor porque el comando de cobertura incluye
todo el bundle; el piso se evalúa sobre el código nuevo de U4.

## Decisiones y notas

- **CDK Overlay**: el diseño y el plan exigen Angular CDK Overlay; se agregó
  `@angular/cdk@20.2.14` (Angular 20) y el CSS de overlay prebuilt en
  `src/styles.css`. `Overlay` es `providedIn: 'root'`, así que no cambia
  `app.config.ts`.
- **SSE de U1**: `ActivityDataService.subscribeEvents()` delega en
  `ViewerDataService.subscribeEvents()` (contrato C2), sin abrir una segunda ACL.
- **Contrato C1 vs backend actual**: `getActivity()` intenta `GET /api/activity`
  según C1 y, si el backend responde 404, se alinea con el endpoint existente
  `GET /api/notifications` (tal como pide la pregunta abierta de C1: alinear las
  rutas con las ya existentes). El adaptador SSE acepta tanto la forma plana del
  contrato como la anidada `notification`/`approval` del backend, por lo que el
  walking skeleton funciona con el backend actual y seguirá funcionando cuando se
  exponga `/api/activity`.
- **Pestaña del shell**: `AppShellComponent` (U1) mantiene `activity` deshabilitada
  porque no está en los directorios que toca este plan; la ruta `/activity` es
  accesible directamente. Habilitarla es un cambio de una línea en U1 para una
  unidad posterior.
- **Sin nuevos elementos de modelo**: solo se consume `ActivityEventView` de C3 y
  se deriva `ToastMessage` para la cola.

## Pendientes / riesgos

1. Alinear `GET /api/activity` (C1) con el backend para que la carga inicial del
   feed no dependa de los eventos SSE.
2. Habilitar la pestaña Actividad en `AppShellComponent` (U1) cuando se autorice
   tocar esa unidad.
3. El piso de 80 % debe re-verificarse en Build and Test con la suite completa y
   `--code-coverage`; el resultado de U4 ya lo supera.
