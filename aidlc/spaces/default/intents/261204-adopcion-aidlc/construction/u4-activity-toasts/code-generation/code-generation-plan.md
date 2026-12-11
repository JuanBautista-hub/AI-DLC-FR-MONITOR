# Code Generation Plan — U4 (u4-activity-toasts)

> **Reparación (Loop-back 1, Build and Test, 2026-12-06).** Este plan se revisa en un nuevo intento tras el loop-back autorizado por la persona («Retry with fix»). Motivo: `GET /api/activity` (contrato C1) **no lo expone el backend**, así que el feed de actividad cae siempre en su fuente de reserva (`/api/notifications`) y no muestra el actor ni la hora del audit (AC4.1.1). Además, la API nueva/reconciliada responde `{ error: string }` en lugar de `application/problem+json` (RFC 9457), que es lo que exige el contrato y la corrección del equipo. Se **conservan** los pasos 1–6 ya construidos y se añaden los pasos 7–13 de la reparación.
>
> **Reparación (Loop-back 5, Build and Test, 2026-12-10).** Este plan se revisa de nuevo tras el loop-back autorizado por la persona («Retry with fix»). Motivo: los cuatro presupuestos de latencia en el navegador (render inicial, reflejo de un evento SSE, apertura de documento y toast visible) quedaban `Unverified` porque ninguna suite mide tiempos. A U4 le tocan dos de los cuatro: **reflejo de un evento SSE < 1 s** (T-SSE) y **toast visible < 1 s** (T-TOAST). Se **conservan** los pasos 1–13 ya construidos y se añaden los pasos 14–16 de la reparación.

## Summary

- Builds: feed de actividad + toasts Angular (US4.1, US5.1) **+ el endpoint de backend `GET /api/activity` que C1 declara y faltaba** **+ las aserciones de reloj de los presupuestos de latencia que declara U4**
- Touches: `src/app/activity/**`, `src/app/shared/toast/**`, `src/app/app.routes.ts`, `features/**`, `server/routes.js`, `server/activity.js`, `server/lib/http.js` (formato de error)
- Tests: escenarios BDD (US4.1/US5.1) + pruebas unitarias por componente (TDD) + aserciones del feed servido desde el audit **+ 2 aserciones de presupuesto de latencia (reflejo de un evento SSE y toast visible), en Chrome Headless**

Metodología `custom`: escenarios BDD primero; luego prueba unitaria antes de cada componente.

## Steps

- [x] Step 1 — BDD scenarios first (US4.1, US5.1): crear `features/activity.feature` con feed con actor/hora, SSE, vacío, evento ilegible, toast con nivel y ráfaga agrupada.
- [x] Step 2 — ActivityFeedComponent: TDD — prueba de estados y actor/hora, luego componente.
- [x] Step 3 — ToastComponent (CDK Overlay): TDD — prueba de niveles, cola limitada, Escape, luego componente.
- [x] Step 4 — Routing `/activity` + integración con `ViewerDataService`/`ViewerStateService` de U1.
- [x] Step 5 — BDD green + refactor.
- [x] Step 6 — Build/test config y documentación (`code-summary` + trazabilidad).
- [x] Step 7 — BDD scenarios de la reparación (US4.1): ampliar `features/activity.feature` con el feed servido desde el audit (`actor`, `timestamp`, `event`, `stage`), el evento ilegible que se omite, y el feed vacío.
- [x] Step 8 — Modelo y adaptadores de la reparación: `src/app/activity/models/activity-view.models.ts` admite la lista plana `ActivityEventView[]` que declara C1 para `GET /api/activity` y conserva la forma actual del feed; `ActivityDataService.getActivity()` deja de necesitar la reserva a `/api/notifications` cuando `/api/activity` responde, y la mantiene como reserva si el backend no está disponible.
- [x] Step 9 — Backend: implementar `GET /api/activity` en `server/routes.js` (con la misma comprobación `sameOrigin` que las demás rutas de solo lectura) y en `server/activity.js` (lectura del audit del intent activo y forma `ActivityEventView[]`: `id`, `timestamp`, `event`, `stage`, `actor`). Se modifica en el sitio, sin duplicados ni ficheros `_modified`.
- [x] Step 10 — Backend: formato de error **RFC 9457** (`application/problem+json`: `type`, `title`, `status`, `detail`) en las respuestas de error de la API nueva/reconciliada (`GET /api/activity`, `GET /api/approvals`, `GET /api/approvals/history`) y en los 403/400 de `sameOrigin` y de ruta insegura. Sin detalles internos (rutas absolutas, stack traces). La ACL del frontend ya normaliza con `parseProblem`, que tolera el formato legado, así que no hay que tocar U1.
- [x] Step 11 — Verificación en caliente: `node server.js` y comprobar que `GET /api/activity` responde 200 con la lista de eventos, que un `Origin` ajeno recibe 403 con `application/problem+json` y que `GET /api/file?path=../../package.json` recibe 400 con `application/problem+json`. Queda registrada en Build and Test.
- [x] Step 12 — BDD green + refactor.
- [x] Step 13 — Build/config y documentación (`code-summary` + `traceability.json` + `source-manifest.json`).

## Pasos de la reparación (Loop-back 5, 2026-12-10)

- [x] Step 14 — **Red**: aserción de reloj del presupuesto de **reflejo de un evento SSE < 1 s** (NFR4.2, T-SSE) en `src/app/activity/activity-view/activity-view.component.spec.ts`: se emite un evento por el `Subject` de eventos y se mide con `performance.now()` el tiempo hasta que el **DOM** refleja el evento (el feed muestra el evento nuevo en `[data-testid="activity-feed-event"]`), y se afirma que queda por debajo de 1000 ms. La aserción comprueba además que el evento **efectivamente cambió el DOM** (el feed pasó de un evento a dos), para que la medición no pueda pasar en vacío. La medición se hace en el runner real (Chrome Headless), que es el motor de navegador del proyecto.
- [x] Step 15 — **Red**: aserción de reloj del presupuesto de **toast visible < 1 s** (NFR4.2, T-TOAST) en `src/app/activity/activity-view/activity-view.component.spec.ts`: con el `ToastService` **real** (no el doble), se emite por el `Subject` de eventos un evento notable y se mide con `performance.now()` el tiempo hasta que el toast está **montado y visible en el DOM** (`[data-testid="toast"]` presente con el mensaje del evento), y se afirma que queda por debajo de 1000 ms. Es el camino real de producción (evento SSE → `ToastService.show()` → overlay del CDK → toast en el DOM); el aserto comprueba que el toast se ve, no solo que la señal cambie. La prueba limpia el overlay del CDK al terminar, como hace `toast.service.spec.ts`.
- [x] Step 16 — **Green + documentación**: las dos aserciones en verde con el comando scoped de la unidad; `unit-test-instructions.md` documenta qué mide cada una, en qué runner y con qué umbral; `code-summary.md` registra los tiempos medidos; `traceability.json` añade las filas de NFR4.2 que cubren estos dos presupuestos. No se relaja ningún umbral: si una aserción no pasa, se investiga el componente o el servicio, nunca se sube el límite.

## Test files (MANDATORY)

- `features/activity.feature`
- `features/steps/activity.steps.ts`
- `src/app/activity/activity-feed/activity-feed.component.spec.ts`
- `src/app/activity/activity-view/activity-view.component.spec.ts`
- `src/app/activity/models/activity-view.models.spec.ts`
- `src/app/activity/services/activity-data.service.spec.ts`
- `src/app/shared/toast/toast.component.spec.ts`

## Assumptions

- Reutiliza `ViewerDataService`/`ViewerStateService` de U1 y el runner de pruebas (TestBed/Karma + Cucumber).
- Sin nuevos elementos de modelo; consume `ActivityEventView` de C3.
- **El backend no tiene runner de pruebas unitarias** (no hay `node:test` ni fichero de tests en `server/`): el comportamiento del endpoint nuevo se verifica en caliente (Step 11) y en Build and Test, y el mapeo a `ActivityEventView` se cubre con aserciones BDD sobre funciones puras. No se añade un runner nuevo al repositorio en este intento.
- La ruta `GET /api/activity` **no cambia** el contrato C1: lo cumple. Lo que cambia es que ahora el backend lo sirva.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "workshop",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona afirmó un enfoque mixto (Q3 = C,B):\n  escenarios BDD antes de implementar y pruebas unitarias TDD; por eso la\n  metodología es `custom` y no una cadencia única.\n- **Cobertura**: piso obligatorio de 80 % de cobertura de líneas, verificado en\n  CI antes de integrar un cambio a `main`.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la\n  `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba,\n  y este piso explícito se suma a ella.\n- **Herramientas**: pendientes de concretar al configurar CI; `node:test`\n  (nativo en Node >= 18) es la opción base para pruebas unitarias y el runner\n  BDD se elegirá junto con el pipeline."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:bb956bac437f9127cb2d4264bce21e5e3d70b5ca1dc4f2e328900791ca347e0e",
  "contract_sha256": "sha256:9df6f503fb4bd4d1264848a5f2f8450daf10b924c637cf47ee8c48597e1a91e4"
}
```
