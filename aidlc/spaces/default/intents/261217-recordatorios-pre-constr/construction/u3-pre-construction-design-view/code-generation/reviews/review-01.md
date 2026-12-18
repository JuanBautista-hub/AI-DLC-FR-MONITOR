## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T03:16:10Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/pre-construction/design-view/design-view.component.ts > retry() | La vista depende de dos miembros de `PreConstructionRemindersService` que no están declarados en el contrato C3: la señal `intent()` (línea 281) y un método `retry` accedido mediante el cast `as unknown as` (líneas 286-288). El contrato C3 solo declara las señales `configuration`, `applicability`, `prompts`, `databaseArtifact`, `uiMockupsArtifact`, `bannerVisible`, `loading` y `error`, y los métodos `load`, `copyPrompt`, `continueToConstruction`, `disableReminder` y `approveReminder`, con la regla de que U3 usa solo ese contrato. Si U2 se implementara estrictamente desde C3, la vista no compilaría y el reintento acabaría en `load('')`, que el servicio ignora; además el cast oculta el acoplamiento al compilador. | Actualizar el contrato C3 en coordinación con U2 para declarar la señal `intent` y un método de reintento contractual, o bien obtener el slug del intent por un medio que sí esté en el contrato (por ejemplo, pasarlo desde la ruta o el estado del visor), eliminar el cast y mantener las pruebas de U2 y U3 alineadas con el contrato actualizado. | New |
| R-02 | Minor | src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.ts > loadVendor() | La carga real del vendor `/vendor/mermaid.js` (inyección de `<script>` y espera de `onload`) no la ejerce ninguna prueba, porque todas instalan `globalThis.mermaid` antes de crear el componente; la cobertura lo confirma (89/108 líneas y 16/37 ramas en el archivo). Además, si el script dispara `onload` sin exponer `globalThis.mermaid`, la promesa queda resuelta a `null` de forma permanente (solo `onerror` la reinicia) y todos los diagramas quedan en fallback hasta recargar la página. | Añadir una spec que cubra el camino del script (carga correcta y fallo) y reiniciar `vendorLoadPromise` cuando el script cargue sin exponer un vendor válido, para que un render posterior pueda recuperarse. | New |
| R-03 | Minor | src/app/pre-construction/models/pre-construction.models.ts > extractMermaidBlocks() e isErDiagramSource() | El extractor exige que el cerco sea exactamente ```` ```mermaid ```` seguido de salto de línea, y la detección exige que el bloque empiece por `erDiagram`. Bloques válidos con espacios iniciales en el cerco, con espacio entre los backticks y el lenguaje, o con un comentario o directiva de configuración previos (`%%`, `---`) se tratan como no ERD y caen a fallback de código fuente. | Hacer la extracción y la detección tolerantes a las variantes comunes de Markdown/Mermaid (espacios iniciales y comentarios o frontmatter previos), o documentar explícitamente la restricción en la vista. | New |
| R-04 | Minor | src/app/pre-construction/design-view/design-view.component.ts > sectionState() y alerta de error | La señal `error` del servicio es compartida también con acciones del banner (por ejemplo, copiar prompt) y la vista la pinta como alerta global propia con botón Reintentar. En `sectionState`, la comprobación de error se evalúa antes que `not-applicable`, de modo que una sección sin contenido que debería mostrar «No aplica» pasa a mostrar error si hay cualquier error del servicio. | Dar prioridad a `not-applicable` cuando la aplicabilidad ya es conocida y acotar la alerta y el reintento al contexto de la vista, o separar el error por recordatorio en el servicio para no presentar como propios errores de otras acciones. | New |
| R-05 | Minor | src/app/pre-construction/design-view/design-view.component.ts > approve() y botones de aprobar | Mientras hay una aprobación en curso solo se deshabilita el botón de la sección activa; el botón de la otra sección sigue habilitado, pero `approve()` retorna en silencio porque `approving()` no es nulo, de modo que el clic se pierde sin estado deshabilitado ni retroalimentación accesible. | Deshabilitar ambos botones (o marcar ambos con `aria-busy`) mientras `approving()` no sea nulo, o permitir aprobaciones independientes con estado propio por recordatorio. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/design-view.feature` | PASS: 13 scenarios (13 passed), 263 steps passed | Los escenarios BDD de la vista de Diseño están en verde. |
| `npx cucumber-js features/pre-construction.feature` | PASS: 22 scenarios (22 passed), 456 steps passed | La suite BDD existente de Pre-Construction no tiene regresiones. |
| `npx ng test --watch=false --include="src/app/pre-construction/mermaid-renderer/**/*.spec.ts" --include="src/app/pre-construction/design-view/**/*.spec.ts"` | PASS: 25 de 25 SUCCESS | Las pruebas de MermaidRenderer y DesignView están en verde. |
| `npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"` | PASS: 10 de 10 SUCCESS | La pestaña «Diseño» y el shell están en verde. |
| `npx ng test --watch=false --code-coverage` | PASS: 589 de 589 SUCCESS; líneas 90 % (3087/3430) | Suite Angular completa en verde y por encima del piso de 80 %; cobertura de los archivos nuevos: design-view 45/48 líneas, mermaid-renderer 89/108 líneas y 16/37 ramas, models 65/65 líneas. |
| `npm run verify:coverage` | PASS: Cobertura Angular 90.00 % (3087/3430 líneas) | Confirma el piso de 80 % de líneas en la app Angular. |
| `npm run lint` | PASS: sin errores | ESLint limpio sobre `server`, `src`, `cucumber.js` y `server.ts`. |
| `npx prettier --check "src/app/pre-construction/**/*.ts" "src/app/app-shell/app-shell.component.ts" "src/app/app-shell/app-shell.component.spec.ts" "src/app/app.routes.ts" "features/steps/design-view.steps.ts"` | PASS: All matched files use Prettier code style | Los archivos nuevos y modificados cumplen el formato del proyecto. |
| `npm run test:server:coverage` | PASS: 165 tests, 0 fail; servidor 90.55 % de líneas | Servidor sin regresiones y por encima del piso; los servicios de Pre-Construction quedan cubiertos (pre-construction-reminders 97.00 %, pre-construction-design 89.51 %). |
| `npm run build:app` | PASS: build Angular correcto; solo la advertencia previa NG8102 en `src/app/document/document-content/document-content.component.ts`, ajena a la unidad | La ruta perezosa `/design` y los componentes de la unidad compilan y se emiten en chunks separados. |
| `npm run build:server` | PASS: compilación TypeScript sin errores | El build del servidor sigue correcto. |

### Summary

La unidad cumple FR4.1–FR4.5, NFR1–NFR3, NFR5 y NFR6: todos los comandos registrados pasan, la suite Angular completa (589/589) y la del servidor (165/165) están en verde, y el piso de 80 % de líneas queda verificado (90.00 % Angular y 90.55 % servidor). La principal preocupación es la desviación del contrato C3: `DesignView` usa la señal `intent` y un método `retry` no declarados en C3 (este último mediante un cast), lo que conviene alinear antes de integrar; el resto son riesgos menores de robustez del carga del vendor Mermaid, variantes de Markdown/Mermaid, alcance del error compartido y estado de concurrencia de los botones de aprobar.
