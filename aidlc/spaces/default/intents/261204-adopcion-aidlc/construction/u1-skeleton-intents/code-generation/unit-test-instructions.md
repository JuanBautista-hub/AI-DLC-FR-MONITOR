# Unit Test Instructions — U1 (u1-skeleton-intents)

## Frameworks

- **BDD**: Cucumber.js + Gherkin (`features/`).
- **Unitarias de componentes/servicios**: runner de Angular (Karma/Jasmine vía `ng test`).
- **Lógica pura** (si aplica): `node:test`.

## Comandos (scoped a esta unidad)

- BDD de esta unidad:
  `npx cucumber-js features/intents.feature`
- Unitarias de esta unidad:
  `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'`

Ambos se ejecutan desde la raíz del workspace y solo cubren los archivos de U1 (`src/app/intents/**` y `features/intents.feature`).

## Cobertura

- Piso del equipo: **80% de líneas para código nuevo**, medido por Build and Test sobre la **suite completa** del proyecto ensamblado. La ejecución unitaria de esta unidad no juzga ese piso por sí sola.
- Objetivo de esta unidad: cobertura de las rutas de los componentes/servicios de Intents.

## Mocking / datos

- `ViewerDataService` se mockea con respuestas de ejemplo (lista de intents, etapas, conflicto estado/audit).
- SSE se simula emitiendo eventos `sync` en el test.

## Orden (custom)

1. Escenarios BDD primero (Step 2).
2. Para cada servicio/componente, prueba unitaria antes del código (TDD).
3. Al final, BDD en verde + refactor.

## Presupuestos de latencia (Loop-back 5, 2026-12-10)

U1 declara dos de los cuatro presupuestos de latencia de NFR4.2. Los dos se comprueban con aserciones de reloj en el runner real del proyecto (**Chrome Headless**, motor de navegador real), dentro de los comandos scoped de esta unidad:

| Presupuesto | Dónde se mide | Umbral |
|---|---|---|
| Render inicial (T-RENDER) | `src/app/intents/intents-view/intents-view.component.spec.ts` (o `intent-list.component.spec.ts`): tiempo entre el arranque del componente y el primer render con datos, con `performance.now()` | < 1000 ms |
| Reflejo de un evento SSE (T-SSE) | `src/app/intents/services/viewer-state.service.spec.ts`: tiempo entre emitir el evento por el `Subject` de eventos y que las señales del servicio reflejen el cambio | < 1000 ms |

Los comandos no cambian: `npx ng test --watch=false --include='src/app/intents/**/*.spec.ts'` y `npx cucumber-js features/intents.feature`. No se relaja ningún umbral: si una aserción no pasa, se investiga el componente.

### Qué mide cada aserción

Las dos usan `performance.now()` y corren dentro del comando scoped de la unidad, en **Chrome Headless** (Karma), que es el motor de navegador real del proyecto. Cada una imprime su tiempo medido en la salida del runner (`[T-RENDER]` y `[T-SSE]`), de modo que cada ejecución deja registrado el valor.

- **T-RENDER** (`src/app/intents/intents-view/intents-view.component.spec.ts`, umbral < 1000 ms): el reloj arranca al crear el componente (`TestBed.createComponent`) y se detiene en el primer render con datos, cuando el DOM ya muestra los `intent-item` de la lista y el `intent-detail` del intent seleccionado. Usa el `ViewerStateService` real y la ACL real (`ViewerDataService` sobre `HttpClient` de pruebas), así que el tiempo recorre arranque, carga, adaptación de la API, señales y render; la API simulada responde al instante (el presupuesto de la API, < 200 ms, es otro).
- **T-SSE** (`src/app/intents/services/viewer-state.service.spec.ts`, umbral < 1000 ms): el reloj arranca al emitir el evento por el `Subject` de eventos y se detiene cuando las señales del servicio reflejan el cambio (lista refrescada y etapa activa nueva). La prueba afirma además que el cambio se reflejó, para que la medición no pueda pasar en vacío.

  Esta aserción mide la propagación hasta las señales del servicio. La
  comprobación del DOM y del `EventSource` real queda pendiente del gate de
  integración; esta medición aislada no se presenta como una medición completa
  del presupuesto visible de UI.
