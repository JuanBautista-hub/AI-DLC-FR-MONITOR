# Code Summary — U1 (u1-skeleton-intents)

Vista Angular de Intents (walking skeleton) sobre la API HTTP/SSE existente del backend. Implementa US1.1 y US1.2 con estado real reconciliado (audit gana sobre `aidlc-state.md`).

## Archivos creados

### Configuración de proyecto
- `package.json` — scripts `build:app` (`ng build`), `build`, `prestart`, `test`, `test:bdd`; dependencias Angular 20, Cucumber 13 y runner Karma.
- `package-lock.json` — lockfile regenerado por `npm install`.
- `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json` — workspace Angular standalone.
- `cucumber.js` — runner BDD con `tsx/cjs` para step definitions TypeScript.
- `web/tailwind.css` — añadidas fuentes `../src/**/*.html` y `../src/**/*.ts` (Tailwind v4).
- `.github/workflows/ci.yml` — CI: install, BDD, unitarias, cobertura, build.
- `server/routes.js` — rutas mínimas `/app/*` (build Angular con fallback SPA) y redirección `/intents` → `/app/intents`.

### Aplicación Angular (`src/`)
- `src/index.html`, `src/main.ts`, `src/styles.css`
- `src/app/app.config.ts`, `src/app/app.routes.ts`
- `src/app/app-shell/app-shell.component.ts` (+ spec) — cabecera, pestañas y `router-outlet`.
- `src/app/intents/models/intent-view.models.ts` (+ spec) — view models (contrato C3) y funciones puras de adaptación/reconciliación.
- `src/app/intents/services/viewer-data.service.ts` (+ spec) — ACL HTTP/SSE (`/api/overview`, `/api/intent`, `/api/events`), errores RFC 9457.
- `src/app/intents/services/viewer-state.service.ts` (+ spec) — estado con signals y refresco por SSE en segundo plano.
- `src/app/intents/intent-list/intent-list.component.ts` (+ spec) — lista con búsqueda y cinco estados.
- `src/app/intents/intent-detail/intent-detail.component.ts` (+ spec) — progreso por etapa y etapa activa real.
- `src/app/intents/intents-view/intents-view.component.ts` (+ spec) — contenedor de la ruta `/intents`.

### BDD (`features/`)
- `features/intents.feature` — 7 escenarios (US1.1 y US1.2).
- `features/steps/intents.steps.ts` — step definitions que ejercitan la capa de view models.

## Decisiones de implementación

- **ACL contra los endpoints existentes**: el contrato C1 dejaba abierto alinear rutas con `api-documentation.md`; `ViewerDataService` adapta `/api/overview`, `/api/intent?name=` y `/api/events` sin añadir endpoints nuevos al backend (coherente con la asunción del plan).
- **Reconciliación audit-equals-truth**: el backend ya aplica `deriveLive`/`reconcileLive`; el adaptador toma `live.stage` como etapa activa (y `current` solo como respaldo), marca `mismatch` y conserva el estado `declared` para la etapa declarada.
- **BDD sobre lógica pura**: los escenarios consumen el módulo de view models (sin Angular), ejecutable en Node vía `tsx/cjs`, lo que mantiene los escenarios rápidos y deterministas.
- **Signals + refresco en segundo plano**: los eventos SSE `change`/`sync` recargan lista y detalle sin volver al estado de carga, evitando parpadeo (NFR4.2).
- **Servido local**: el backend existente sirve el build Angular en `/app/` con fallback SPA; `/intents` redirige a `/app/intents`. No se modificó el `public/index.html` existente.
- **Tailwind compartido**: los templates usan clases del tema existente (`bg-panel`, `text-ink`, `border-border`, etc.); `web/tailwind.css` escanea `src/` para generarlas.

## Pruebas

### Comandos ejecutados (desde la raíz del workspace)

#### En este intento (reparación, pasos 11–13)

- BDD de la unidad:
  `npx cucumber-js features/intents.feature`
  → **7 escenarios, 70 pasos: PASS**
- Unitarias de la unidad:
  `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'`
  → **71 tests: PASS** (Chrome Headless 158.0.0.0)
- Suite completa del proyecto:
  `npm test`
  → **229 tests: PASS** (Chrome Headless 158.0.0.0)
- Build Angular:
  `npm run build:app` → **OK** (`dist/app/browser`), con avisos existentes de
  hojas de estilo absolutas no localizadas.
- Build Tailwind:
  `npm run build:css` → **OK**.
- La suite completa también ejecutó las dos aserciones de latencia y ambas
  pasaron.
- Tiempos medidos por las aserciones de reloj (NFR4.2):
  `[T-RENDER]` **4,6 ms** en la ejecución scoped y **4,0 ms** en la suite completa
  (umbral < 1000 ms); `[T-SSE]` **0,00 ms** en la ejecución scoped y en la
  suite completa (umbral < 1000 ms; la propagación a señales es síncrona y
  queda por debajo de la resolución del reloj).

#### En el intento anterior (pasos 1–10; no se re-ejecutaron en esta reparación)

- Suite completa + cobertura:
  `npx ng test --watch=false --code-coverage`
  → **67 tests: PASS**; líneas **92.61%**, ramas **88.99%**, sentencias **92.3%**, funciones **92.06%**
- Build:
  `npm run build:app` → **OK** (`dist/app/browser`)
  `npm run build:css` → **OK**
- Humo de servido: servidor creado en memoria; `GET /app/` → 200 con `<app-root>`; `GET /api/overview` → 200 con JSON.

La cobertura supera el piso del equipo (80% de líneas). Build and Test debe medir el piso sobre la suite completa del proyecto ensamblado; esta unidad no lo juzga por sí sola. En esta reparación no se volvió a medir la cobertura: las cifras anteriores son las del intento previo.

### Pruebas escritas pero no ejecutadas

- `.github/workflows/ci.yml` no se ejecutó: no hay runner de GitHub Actions en este entorno. El workflow es configuración; los comandos que contiene sí se ejecutaron localmente salvo el propio runner de CI.

## Desviaciones y notas

- Se añadió el servido mínimo en `server/routes.js` (permitido por la asunción del plan: "no se cambia el backend salvo lo necesario para servir `index.html`/assets").
- Se añadió `.github/workflows/ci.yml` como parte de "CI config" del paso 10.
- No se configuró ESLint/Prettier en esta unidad: el paso 10 del plan acota la configuración a build (`ng build`) y test. Queda como deuda para `ci-pipeline`/calidad.
- El build Angular emite dos avisos cosméticos ("Unable to locate stylesheet") por los `<link>` absolutos `/vendor/fontawesome/...` y `/tailwind.css`; los enlaces se conservan en `index.html` y el backend los sirve en tiempo de ejecución.
- Angular 20.3 + TypeScript 5.9 (el plan no fijaba versión); Chrome Headless está disponible para Karma.

## Reparación (Loop-back 5, Build and Test, 2026-12-10)

Los pasos 1–10 se verificaron sin cambios: los ficheros que el plan nombra siguen construidos y las dos suites de la unidad estaban en verde antes de tocar nada (7 escenarios BDD; 71 pruebas unitarias en Chrome Headless).

Se añadieron las dos aserciones de reloj de los presupuestos de latencia que declara U1 (NFR4.2). Son pruebas nuevas dentro de los `*.spec.ts` que el plan nombra; no se añadió ninguna dependencia ni configuración y no se cambió ningún componente de producción.

### Archivos modificados en esta reparación

- `src/app/intents/intents-view/intents-view.component.spec.ts` — nuevo bloque `IntentsViewComponent — presupuesto de render inicial (NFR4.2 · T-RENDER)`.
- `src/app/intents/services/viewer-state.service.spec.ts` — nueva prueba `refleja un evento SSE en las señales en menos de 1 s (NFR4.2 · T-SSE)`.

### Decisiones de la reparación

- **T-RENDER mide el camino cliente real**: la prueba usa el `ViewerStateService` real y la ACL real (`ViewerDataService` sobre `HttpClient` de pruebas), de modo que el reloj recorre arranque del componente, carga, adaptación de la API, señales y render hasta que el DOM muestra la lista y el detalle. La API simulada responde al instante: el presupuesto de la API (< 200 ms) es otro.
- **T-SSE mide hasta las señales, no hasta el DOM**: el reloj arranca al emitir el evento por el `Subject` de eventos y se detiene cuando las señales del servicio reflejan el cambio; la prueba afirma además que el cambio se reflejó, para que la medición no pase en vacío.
- **El umbral no se relaja**: 1000 ms en ambas aserciones. Si una fallara, se investigaría el componente o el servicio, nunca se subiría el límite.

### Tiempos medidos

| Presupuesto | Ejecución scoped (1.ª) | Ejecución scoped (2.ª) | Suite completa | Umbral |
|---|---|---|---|---|
| Render inicial (T-RENDER) | 5,3 ms | 4,3 ms | 2,4 ms | < 1000 ms |
| Reflejo de un evento SSE (T-SSE) | 0,00 ms | 0,00 ms | 0,00 ms | < 1000 ms |

El valor de T-SSE queda por debajo de la resolución de `performance.now()` en Chrome Headless: la propagación del evento a las señales es síncrona.
