# Integration Test Instructions — recordatorios-pre-construction

> Fuentes: `u1-pre-construction-skeleton/code-generation/unit-test-instructions.md`, `u2-pre-construction-banner/code-generation/unit-test-instructions.md`, `u3-pre-construction-design-view/code-generation/unit-test-instructions.md`, `contract-summary.md` (C1, C2, C3), `requirements.md` y `team.md` (Testing Posture).
> Estrategia activa: **Standard** — pruebas unitarias por componente (5-8 por componente) más integración en las fronteras clave; mantener la suite existente en verde.

## Alcance de integración

- **C1 (API HTTP `/api/pre-construction`) y C2 (SSE `GET /api/pre-construction/events?intent=<slug>`)** — proveedor U1, consumidor U2. Las pruebas de integración de rutas, validación, mismo origen/`x-viewer-token`, errores RFC 9457 (400/403/404/409/500), snapshot inicial y eventos SSE viven en `server/tests/pre-construction-routes.test.js` (ejecutadas por `npm run test:server:coverage`).
- **C3 (`PreConstructionRemindersService`)** — proveedor U2, consumidor U3 (`DesignView`). La integración entre `DesignView`/`MermaidRenderer` y el servicio (señales `databaseArtifact`, `uiMockupsArtifact`, `configuration`, `applicability`, `loading`, `error`; `load` y `approveReminder`) se ejercita en `src/app/pre-construction/design-view/design-view.component.spec.ts` y en los escenarios BDD de `features/design-view.feature`.
- **Flujo completo banner/servicio** — U2 sobre U1: escenarios BDD de `features/pre-construction.feature` que instancian `PreConstructionRemindersService` y `PreConstructionBannerComponent` reales con dobles de `HttpClient`, `ViewerDataService`, `EventSource`, portapapeles y confirmación.
- **Integración con el shell** — pestaña «Diseño» y banner en `AppShellComponent` (`src/app/app-shell/app-shell.component.spec.ts`).

## Frameworks y configuración

- **Servidor**: `node:test` nativo con Node 22 (con `tsx/cjs` y `coverage-redirect.cjs` para el comando de cobertura).
- **Angular**: Karma + Jasmine + ChromeHeadless (`karma.conf.cjs`, motor Chromium real).
- **BDD**: Cucumber + Gherkin en español (`cucumber.js`, `features/`, `features/steps/` con `tsx/cjs`); los steps se ejecutan en Node con dobles (evidencia de integración, no de navegador real; el comportamiento UI se verifica además en ChromeHeadless vía Karma).

## Cómo ejecutar las pruebas

Suite BDD completa (incluye `features/pre-construction.feature` — 23 escenarios — y `features/design-view.feature` — 13 escenarios; 204 escenarios en total):

```bash
npx cucumber-js
```

Pruebas de servidor, incluidas las de integración de rutas HTTP y SSE, con cobertura y piso de 80 % de líneas:

```bash
npm run test:server:coverage
```

Pruebas Angular completas de la app (incluidas las specs de `src/app/pre-construction/**` y `app-shell`), con cobertura:

```bash
npx ng test --watch=false --code-coverage
```

Comprobación del piso de cobertura Angular (80 % de líneas) sobre el reporte generado:

```bash
npm run verify:coverage
```

Comandos de la unidad (ejecutables por separado si se quiere acotar):

```bash
npx cucumber-js features/pre-construction.feature
npx cucumber-js features/design-view.feature
npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"
npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"
node --test server/tests/pre-construction-reminders.test.js server/tests/pre-construction-design.test.js server/tests/pre-construction-routes.test.js
```

## Objetivos de cobertura

- Piso de **80 % de líneas** en la app Angular y en el servidor, medido por Build and Test sobre la suite completa (`verify:coverage` para Angular y `--test-coverage-lines=80` en `test:server:coverage` para el servidor).
- No se fijan umbrales por unidad en los comandos unitarios; el piso es del proyecto sobre el conjunto de la suite.
- Las specs unitarias por unidad no sustituyen a las pruebas de integración; ambos niveles conviven.

## Gestión de datos y entorno

- Servidor: directorios temporales dentro del proyecto configurados vía `AIDLC_ROOT`/`AIDLC_DATA_DIR` de prueba y limpiados al terminar; stubs del almacén para las rutas; sin llamadas a red externa.
- Angular: `HttpTestingController`/`provideHttpClientTesting` para la API; stubs de `EventSource` (SSE nuevo y estado/SSE existente del visor); `spyOn` para portapapeles y confirmación; sin red real.
- BDD: dobles de HTTP, `ViewerDataService`, `EventSource`, portapapeles, confirmación y `mermaid`; sin navegador real ni red.
- Restaurar espías/stubs, cerrar `EventSource` simulados y limpiar timers tras cada prueba; no dejar estado en `data/`.
