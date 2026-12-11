# Code Summary — U2 (u2-pipeline-document)

Vista Angular de pipeline y de documento sobre la API HTTP/SSE existente del backend. Implementa US2.1 (timeline de etapas con estado real y estado desconocido etiquetado) y US2.2 (artefactos de la etapa activa y render de documento), reutilizando `ViewerDataService`/`ViewerStateService` de U1.

## Archivos creados

### Modelos puros y lógica de vista
- `src/app/pipeline/models/pipeline-view.models.ts` (+ `pipeline-view.models.spec.ts`) — agrupación por fase en orden canónico, etiquetas de estado (incluye «Desconocida»), estado del timeline y de los artefactos, tamaño legible. Sin dependencias de Angular.
- `src/app/document/models/document-view.models.ts` (+ `document-view.models.spec.ts`) — render seguro de Markdown (escape de HTML, énfasis, código, enlaces solo http/https, listas, tablas, citas), JSON, tablas TSV/CSV y estado del documento. Sin dependencias de Angular.

### Componentes de pipeline
- `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` (+ spec) — timeline presentacional con los cinco estados; selección por clic y navegación con flechas/Home/End; etiqueta explícita del estado desconocido.
- `src/app/pipeline/stage-artifacts/stage-artifacts.component.ts` (+ spec) — lista de artefactos con unidad, tamaño y tipo; estados vacío/carga/error/parcial; abre artefactos legibles y deshabilita los no disponibles.
- `src/app/pipeline/pipeline-view/pipeline-view.component.ts` (+ spec) — contenedor de `/pipeline`: reutiliza el intent seleccionado de U1, auto-selecciona la etapa activa, carga artefactos bajo demanda y refresca por SSE (el detalle se recarga con `ViewerStateService` y el efecto recarga los artefactos).

### Visor de documento
- `src/app/document/document-viewer/document-viewer.component.ts` (+ spec) — componente reutilizable (contrato C4) con inputs `path`/`kind` y output `closed`; render Markdown escapado, JSON, tabla, imagen y HTML en `sandbox`; estados vacío/carga/éxito/error/parcial; rechaza rutas no confinadas sin llamar a la API.

### BDD
- `features/pipeline.feature` — 7 escenarios (US2.1 y US2.2).
- `features/steps/pipeline.steps.ts` — step definitions sobre la capa pura (sin Angular), ejecutables con `tsx/cjs`.

## Archivos modificados (aditivos, sin romper U1)

- `src/app/intents/models/intent-view.models.ts` — tipos y adaptadores de `StageArtifact` (`GET /api/stage`) y `DocumentView` (contrato C1 `GET /api/file`), más utilidades puras de confinamiento de ruta, tipo de documento y URL `raw`. La dirección de dependencia sigue siendo U2 → U1.
- `src/app/intents/services/viewer-data.service.ts` (+ spec) — métodos aditivos `getStageFiles(intent, phase, stage)` y `getDocument(path)`; este último rechaza rutas fuera de la raíz sin HTTP y sirve imágenes/HTML sin pedir contenido. Errores normalizados a RFC 9457 (`ViewerProblemError`).
- `src/app/app.routes.ts` — rutas `/pipeline` y `/document` (lazy, standalone).
- `src/app/app.config.ts` — `withComponentInputBinding()` para enlazar `path`/`kind` de la ruta `/document`.
- `src/app/app-shell/app-shell.component.ts` (+ spec) — pestaña Pipeline habilitada; la prueba de shell se actualiza al nuevo comportamiento.
- `package.json` — scripts `test` (toda la app), `test:intents`, `test:pipeline-document`, `test:bdd`, `test:bdd:intents`, `test:bdd:pipeline`.
- `.github/workflows/ci.yml` — BDD de todas las features y unitarias de toda la app; se mantiene el paso de cobertura de la suite completa.

## Decisiones de implementación

- **Reutilización de U1**: el timeline lee `ViewerStateService.selected()` (etapas y etapa activa reales); los artefactos y el documento usan el ACL `ViewerDataService` extendido. No se duplica el acceso HTTP/SSE ni la reconciliación audit/estado.
- **SSE sin recargar**: el contenedor escucha los cambios de `selected()` que ya refresca `ViewerStateService`; al cambiar el detalle recarga los artefactos de la etapa seleccionada. No se abre una segunda conexión `EventSource`.
- **Seguridad del documento (NFR4.3)**: `isSafeDocumentPath` rechaza rutas absolutas, `..` y segmentos ocultos en cliente y servicio; todo el texto se escapa antes de insertar etiquetas; el HTML se muestra en `iframe sandbox=""` servido por `/raw` (CSP del backend). El sanitizador de Angular queda como defensa en profundidad (no se usa `bypassSecurityTrustHtml`).
- **Estados parciales**: el estado de etapa desconocido se agrupa y etiqueta sin romper el timeline; artefactos no legibles marcan el estado parcial. El visor muestra la marca de parcial y el aviso de documento no disponible sin bloquear el resto.
- **Contrato C4**: `DocumentViewerComponent` expone `path`, `kind` y `closed`, por lo que U3 puede reutilizarlo tal cual.

## Pruebas

### Comandos ejecutados (desde la raíz del workspace)

- BDD de la unidad:
  `npx cucumber-js features/pipeline.feature`
  → **7 escenarios, 69 pasos: PASS**
- BDD completo:
  `npx cucumber-js`
  → **14 escenarios, 111 pasos: PASS** (Intents + Pipeline)
- Unitarias de la unidad (comando exacto de las instrucciones):
   `npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts'`
  → **51 tests: PASS**
- Suite completa + cobertura:
   `npx ng test --watch=false --code-coverage`
  → **230 tests: PASS**; líneas **93.10%**, ramas **74.25%**, sentencias **90.67%**, funciones **93.40%**
- Build:
  `npm run build:app` → **OK** (`dist/app`)
  `npm run build:css` → **OK**

La cobertura de líneas supera el piso del equipo (80%). Build and Test debe medir el piso sobre la suite completa del proyecto ensamblado; esta unidad no lo juzga por sí sola.

### Pruebas escritas pero no ejecutadas

- `.github/workflows/ci.yml` no se ejecutó: no hay runner de GitHub Actions en este entorno. El workflow es configuración; sus comandos sí se ejecutaron localmente salvo el propio runner de CI.

## Desviaciones y notas

- Se ampliaron de forma aditiva los modelos y el ACL de U1 (`intent-view.models.ts`, `viewer-data.service.ts`) porque el contrato C1 ya define `DocumentView` y el componente de documento depende de `ViewerDataService` según `components.md`. La alternativa (otro servicio HTTP en U2) duplicaba el manejo de errores RFC 9457.
- Se actualizó la prueba de `AppShellComponent` para reflejar la pestaña Pipeline habilitada (paso de routing).
- El build Angular emite dos avisos cosméticos («Unable to locate stylesheet» por `/vendor/fontawesome/...` y `/tailwind.css`), ya presentes en U1; los sirve el backend en tiempo de ejecución.
- El test de imagen produce un 404 de `/raw/aidlc/captura.png` en Karma (no hay backend en la prueba); es esperado y no afecta al resultado.

## Reparación (Loop-back 5, Build and Test, 2026-12-10)

Los pasos 1–7 se verificaron sin cambios: las dos suites de la unidad estaban en verde antes de tocar nada (50 pruebas unitarias en Chrome Headless y 7 escenarios BDD).

Se añadieron las tres aserciones de reloj de los presupuestos de latencia que declara U2 (NFR4.2): render inicial del timeline, reflejo de un evento SSE y apertura de documento. Son pruebas nuevas dentro de los `*.spec.ts` que el plan nombra; no se añadió ninguna dependencia ni configuración y no se cambió ningún componente de producción.

### Archivos modificados en esta reparación

- `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` — doble `LatencyDataStub` (detalle y artefactos síncronos, flujo SSE como `Subject`) y bloque `PipelineViewComponent · presupuestos de latencia (NFR4.2)` con las aserciones **T-RENDER** y **T-SSE**. Los tests existentes no se tocaron.
- `src/app/document/document-viewer/document-viewer.component.spec.ts` — constante `DOCUMENT_OPEN_BUDGET_MS = 1000`, helper `renderUntil` y la aserción **T-DOC**. Los tests existentes no se tocaron.

### Decisiones de la reparación

- **T-RENDER mide el camino cliente real**: el reloj arranca antes de `TestBed.createComponent` e incluye el primer `ngOnInit` (`state.load()`), la adaptación de la API, las señales y el render hasta que el DOM muestra el timeline con la etapa activa y los artefactos de esa etapa.
- **T-SSE recorre el estado real de U1**: el bloque usa el `ViewerStateService` real (solo lectura, sin modificarlo) con el `ViewerDataService` sustituido por el doble; el evento entra por el `Subject` de `subscribeEvents()`, pasa por la recarga del detalle, llega a las señales y el efecto del componente recarga los artefactos. Un doble del estado habría medido código de prueba, no de producción.
- **T-DOC arranca al fijar `path`**: la ventana incluye la petición del documento, su respuesta y el primer render del contenido.
- **Sin latencia artificial**: los dobles responden de forma síncrona; no se mide el presupuesto de API (< 200 ms), que es otro.
- **El umbral no se relaja**: 1000 ms en las tres aserciones. Si una fallara, se investigaría el componente o el servicio, nunca se subiría el límite.

### Tiempos medidos

| Presupuesto | Ejecución final | Rango en este intento | Umbral |
|---|---|---|---|
| Render inicial del timeline (T-RENDER) | 3,90 ms | 3,40 – 13,90 ms | < 1000 ms |
| Reflejo de un evento SSE (T-SSE) | 0,90 ms | 0,90 – 1,00 ms | < 1000 ms |
| Apertura de documento (T-DOC) | 0,60 ms | 0,50 – 0,60 ms | < 1000 ms |

Los tiempos salen en la salida del runner (`LOG: '[NFR4.2 · …] … ms (presupuesto < 1000 ms)'`), en Chrome Headless 158.0.0.0 (Windows 10).

### Comandos ejecutados en esta reparación

- Unitarias de la unidad:
  `npx ng test --watch=false --include='src/app/pipeline/**/*.spec.ts' --include='src/app/document/**/*.spec.ts'`
  → **53 tests: PASS** (Chrome Headless 158.0.0.0); el árbol sin tocar daba 50.
- BDD de la unidad:
  `npx cucumber-js features/pipeline.feature`
  → **7 escenarios, 69 pasos: PASS**, antes y después de los cambios.

### Nota

Los pasos 8–10 no produjeron un Red real: las tres aserciones pasaron en su primera ejecución porque los componentes ya cumplen el presupuesto y el plan no pide ningún cambio de producción. No se fabricó un fallo para tener una salida Red; el resultado registrado es el real.
