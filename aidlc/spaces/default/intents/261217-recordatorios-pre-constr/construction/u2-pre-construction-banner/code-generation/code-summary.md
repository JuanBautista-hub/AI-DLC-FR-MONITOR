# Resumen de código — `u2-pre-construction-banner`

## Archivos creados o modificados

### Código de aplicación

- `src/app/pre-construction/services/pre-construction-reminders.service.ts`: ACL HTTP con token, señales de estado, acciones del banner y C2 mediante `fetch` streaming con `x-viewer-token`, `Last-Event-ID`, parser incremental SSE, backoff 1–30 s y cancelación/descartado de streams obsoletos. `EventSource` queda solo para el estado del visor.
- `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts`: banner no modal, acciones accesibles, confirmación de proyecto no bloqueante, confirmación de copiado, estado de conexión y `data-testid`.
- `src/app/app-shell/app-shell.component.ts`: no requirió cambios en este intento; ya integra el banner y carga el intent.
- `src/app/pre-construction/models/pre-construction.models.ts`: no requirió cambios en este intento.

### Pruebas

- `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts`: añadieron escenario BDD que comprueba C2 autenticado con token y el cambio de visibilidad desde un evento `reminders`.
- `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts`: mocks de fetch/ReadableStream y cobertura de autenticación, snapshots, eventos fragmentados, `Last-Event-ID`, reconexión y cancelación de streams obsoletos, junto con las acciones previas.
- `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts` y `src/app/app-shell/app-shell.component.spec.ts`: suites conservadas y verificadas.

## Decisiones clave

- C2 envía `x-viewer-token` en el encabezado de `fetch`; no expone el token en la URL ni usa `EventSource` nativo para este stream.
- Reconectar solicita el snapshot actual (no replay); las signals se actualizan solo con eventos parseados y válidos del intent actual.
- El contrato C1 y el riesgo R-01 aceptado en Contract Design se conservan.

## Verificación

- BDD: `npx cucumber-js features/pre-construction.feature` — 23 escenarios, 476 pasos aprobados.
- Angular Pre-Construction: `npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"` — 62/62.
- Integración shell: `npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"` — 10/10.
- Build: `npm run build:app` y `npm run build:server` — correctos. Angular informó el warning NG8102 preexistente en `document-content.component.ts`.
- ESLint del alcance U2 — correcto. Prettier en todos los archivos listados — correcto.
- No quedaron pruebas escritas sin ejecutar; no se cambió ningún umbral de cobertura.

## Desviaciones

- El cliente C2 se cambió de EventSource a `fetch` streaming según la aclaración posterior Q7 del contrato. Las instrucciones de prueba previas mencionaban EventSource para C2; se actualizaron los dobles de prueba en el código, sin modificar los artefactos aprobados del plan ni las instrucciones.
