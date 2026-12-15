# Resumen de código — acceso al workspace interactivo

## Situación de partida

El commit `f7cecdd` («Rediseño worflow») de la rama `feat/visor-aprobaciones-y-actividad` ya contenía la pestaña Workspace, la bifurcación Markdown → `/workspace` en `PipelineViewComponent`, el retorno y el estado vacío de `WorkspaceViewComponent`, y la feature BDD. Sobre ese árbol, la ejecución dirigida fallaba:

- `npx cucumber-js features/workspace-navigation.feature`: error de análisis, porque la feature en español no declaraba `# language: es`.
- `npx ng test ...` dirigido: `TOTAL: 4 FAILED, 34 SUCCESS`. El fixture por defecto de `pipeline-view.component.spec.ts` era `result.json`, mientras que tres pruebas esperaban `functional-spec.md` y la prueba «abre y cierra» esperaba el lector inline para un Markdown.

Esta ejecución completa y corrige las regresiones del plan sin reescribir la implementación ya presente.

## Orden seguido (Testing Contract `custom`)

1. **BDD primero**: se corrigió `features/workspace-navigation.feature` (`# language: es`, narrativa y escenario) y se endureció el paso `Entonces` para que un resultado `TOTAL: N FAILED, M SUCCESS` no cuente como verde.
2. **Pruebas unitarias antes del código**: se corrigieron y añadieron las regresiones Angular.
3. **Red registrado** antes de tocar producción: `npx cucumber-js features/workspace-navigation.feature` → `1 scenario (1 failed)`, con Angular `TOTAL: 1 FAILED, 40 SUCCESS` (`Expected null not to be null.`: faltaba `data-testid="workspace-empty-return"`).
4. **Green**: se añadió el `data-testid` al botón «Volver a Intents» del estado vacío.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `features/workspace-navigation.feature` | `# language: es`, narrativa y nombre del escenario que recorre acceso, apertura con contexto, retorno y lector no Markdown. |
| `features/steps/workspace-navigation.steps.ts` | El paso `Entonces` exige `TOTAL: N SUCCESS` y ningún `FAILED`; formato Prettier. |
| `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` | Fixture por defecto Markdown (`functional-spec.md`). La prueba «abre y cierra» pasa a ser la regresión no Markdown (`result.json`): monta `DocumentViewerComponent`, no navega y «Volver a artefactos» restaura la lista. Formato Prettier. |
| `src/app/workspace/workspace-view/workspace-view.component.spec.ts` | Nuevas pruebas: acceso identificable a Intents desde el estado vacío, retorno al origen guardado `/pipeline` con «Volver a artefactos» y ausencia de llamada a `requestFullscreen()`. Formato Prettier. |
| `src/app/workspace/workspace-view/workspace-view.component.ts` | `data-testid="workspace-empty-return"` en el botón del estado vacío; formato Prettier (plantilla reflujada, sin cambio de lógica). |

Sin cambios en esta ejecución, pero ya implementados y verificados: `src/app/app-shell/app-shell.component.ts`, `src/app/app-shell/app-shell.component.spec.ts` y `src/app/pipeline/pipeline-view/pipeline-view.component.ts`. No se modificaron rutas, servidor, contratos, dependencias ni modelo de datos.

## Resultados

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include=…app-shell… --include=…pipeline-view… --include=…workspace-view…` | `TOTAL: 41 SUCCESS` (línea base 34/34 + 7 regresiones) |
| `npx cucumber-js features/workspace-navigation.feature` | `1 scenario (1 passed)`, `12 steps (12 passed)` |
| `npm run build:app` | Correcto (solo avisos CommonJS preexistentes de `@xterm`) |
| `npm run lint` | Correcto, sin errores |
| `npm run format:check:all` | Falló en la ejecución original: 131 archivos, 129 solo por CRLF (resuelto en el loop-back 1, ver abajo) |

## Brechas

- **`format:check:all`** (resuelto en el loop-back 1 en cuanto a formato real; los CRLF por `core.autocrlf=true` siguen sin tocarse): el checkout usa `core.autocrlf=true` y Prettier exige `endOfLine: lf`, así que 129 de los 131 avisos son solo de finales de línea CRLF. Con los mismos globs y `--end-of-line auto` quedan 2 archivos con formato real pendiente, ambos fuera del alcance del plan y modificados en `f7cecdd`: `src/app/workspace/content-view/content-view.component.ts` y `src/app/workspace/outline-panel/outline-panel.component.ts`. No se tocaron ni se relajó la configuración.
- **Cobertura del 80 %**: no se midió en esta etapa (el plan solo pide comandos dirigidos). La verificación completa queda para Build and Test, sin bajar el piso.
- **Red previo a la implementación**: la implementación de producción ya estaba en HEAD, así que el Red registrado corresponde a las regresiones nuevas y corregidas, no a la ausencia total de la funcionalidad. No se revirtió el árbol para reproducirlo.

## Loop-back 1 (Build and Test): reparación de formato
Paso 7 del plan, ejecutado tras la elección «Retry with fix».

### Archivos modificados
| Archivo | Cambio |
|---|---|
| `src/app/workspace/content-view/content-view.component.ts` | Solo espacios y saltos de línea (`prettier --write`); sin cambios de lógica. |
| `src/app/workspace/outline-panel/outline-panel.component.ts` | Solo espacios y saltos de línea (`prettier --write`); sin cambios de lógica. |

No se tocaron la configuración de Prettier, los umbrales, las pruebas ni el resto del código.

### Comandos y resultados
| Comando | Resultado |
|---|---|
| `npx prettier --write` sobre los dos archivos | Código 0; ambos reformateados |
| `npx prettier --check --end-of-line auto "src/app/**/*.ts" "server/**/*.{js,ts}" "features/steps/**/*.ts" eslint.config.js karma.conf.cjs "scripts/**/*.mjs" package.json angular.json .github/workflows/ci.yml` | `All matched files use Prettier code style!` (código 0, sin avisos) |
| `npm run lint` | Correcto, código 0 |
| `npx ng test --watch=false` con los tres specs dirigidos del plan | `TOTAL: 41 SUCCESS` |
| `npx ng test --watch=false --include='src/app/workspace/**/*.spec.ts'` | `TOTAL: 129 SUCCESS` |

### Brechas
- `npm run format:check:all` sin `--end-of-line auto` no se reejecutó: sigue fallando por CRLF en el checkout (`core.autocrlf=true` frente a `endOfLine: lf`), un efecto del entorno ajeno a este cambio.

## Paso 8: migración del CSS de componentes a Tailwind (completo)
Estado: los 14 componentes (12 del plan original más `ai-view` y `terminal-view`, ampliación pedida por la persona con «migra a tailwind») están migrados; el escenario BDD está en Verde y el paso 8 queda marcado como hecho.
### Archivos
- Nuevos: `features/tailwind-component-styles.feature`, `features/steps/tailwind-component-styles.steps.ts`.
- Migrados (propiedad `styles`/`styleUrl` eliminada, utilidades Tailwind en la plantilla): `app-shell`, `approvals-view`, `document-viewer`, `intent-list`, `pipeline-timeline`, `pipeline-view`, `block-actions`, `content-view`, `editor-panel`, `outline-panel`, `tools-panel` y `workspace-view`. No se editó `web/tailwind.css`.
### Equivalencias no triviales
- `:host` de `tools-panel` pasa a `host: { class: 'block min-w-64 text-[#172033]' }`.
- Estados con `[class.x]` que llevaban estilos (`document-fullscreen`, `document-bookmarked`, `intent-card-selected`, `phase-active`, `stage-row-active`, `document-open`, `expanded`, `with-tools`): se conservan como ganchos y los estilos se aplican con `[class]` condicional de utilidades; las utilidades que se excluyen entre sí van en ramas distintas del ternario para no depender del orden del CSS generado.
- `app-shell`: `app-shell-assistant.css` dejó de referenciarse y se eliminó en la ampliación posterior de este paso (ver más abajo). `.viewer-nav .btn:not(.primary):not(:hover){background:transparent}` pasa a `[&:not(.primary):not(:hover)]:bg-transparent`; el fondo del `ai-toggle` expandido usa `bg-brand-soft!` para igualar la especificidad original.
- `workspace-view` ya mezclaba utilidades con `styles`; como `styles` ganaba, los valores efectivos (fondo `panel` sólido, bordes `#dc2626`/`#d97706`, `h-10`, `py-0`, `basis-[14rem]`) se llevaron a las utilidades. `max-[80rem]` y `max-[56rem]` salen en ese orden en `public/tailwind.css`, de modo que el más estrecho gana.
- `tools-panel`: la migración inicial expresó los selectores de elemento con variantes descendientes en el `<aside>`; el paso 9 las sustituyó por clases en cada elemento (ver «Paso 9»).
- `editor-panel`: `:focus-visible` del componente pasa a `[&_:focus-visible]:outline-3 …` en la sección.
### Red (antes de migrar)
`npx cucumber-js features/tailwind-component-styles.feature` → 1 scenario (1 failed), 12 steps (11 passed, 1 failed); 14 componentes con CSS propio: los 12 del plan más `ai-view.component.ts` y `terminal-view.component.ts` (ambos con `styleUrl` a un `.css`).
### Resultados (tras migrar los 12)
| Comando | Resultado |
|---|---|
| `npx cucumber-js features/tailwind-component-styles.feature` | Sigue en Red: solo `ai-view` y `terminal-view` |
| `npx cucumber-js features/workspace-navigation.feature` | 1 scenario (1 passed) |
| specs de los 12 componentes | `TOTAL: 154 SUCCESS` |
| `npx ng test --watch=false` | `TOTAL: 432 SUCCESS` |
| `npm run build:css` / `npm run build:app` | Código 0 (avisos previos de `@xterm/xterm` no ESM) |
| `npm run lint` | Código 0 |
| `npx prettier --check --end-of-line auto …` | `All matched files use Prettier code style!` |
### Ampliación: `ai-view` y `terminal-view`
- `ai-view.component.ts`: `styleUrl` eliminado; `:host` → `host: { class: 'flex min-h-0 flex-1 flex-col gap-3.5 overflow-auto p-3.5 text-[0.8125rem]' }`; tarjetas, `summary`, rejilla de campos, entradas de contexto, `.compact`, `.btn:disabled` (`disabled:opacity-55 disabled:cursor-not-allowed` en los botones que pueden deshabilitarse), `.folder i` (`text-yellow`), conversación (`not-first:mt-2` para `article + article`) y compositor pasan a utilidades; `color-mix(...)` como valor arbitrario. Se conservan los ganchos `provider-settings`, `context-card`, `conversation`, `composer`, etc.
- `terminal-view.component.ts`: `styleUrl` eliminado; `:host` → `host: { class: 'block' }`. `::before` del estado → `before:…`; `[data-state=…]` → `data-[state=…]:[--status-tone:…]`; `clamp()` → `px-[clamp(…)]`, `p-[clamp(…)]`, `h-[clamp(15rem,42.5vh,34rem)]`; `@media (max-width: 40rem)` → `max-[40rem]:top-3/4`; `.terminal-panel:fullscreen` → `[&:fullscreen]:…` en el panel (con `group/panel`) y `group-[:fullscreen]/panel:…` en `.console`, `.console-body` y `.terminal-host` (el CSS generado contiene `:is(:where(.group\/panel):fullscreen …)`). Colores hex de la consola como valores arbitrarios. Se conserva `.console-hint` (lo usa el spec).
- Archivos eliminados: `src/app/ai/ai-view/ai-view.component.css`, `src/app/terminal/terminal-view/terminal-view.component.css`, `src/app/app-shell/app-shell-assistant.css`.
- `app-shell-assistant.css`: antes de borrarlo se comprobó regla por regla contra `app-shell.component.ts` (`fixed`/`z-60`/`end-3.5`/sombra, `bottom` del lanzador y de la ventana, color del icono y de `aria-expanded`, fondo `brand-soft` del `ai-toggle`, tamaños normal y `expanded` con `min()`/`calc()`/`dvh`, `[hidden]`, barra, título, subtítulo, controles con hover y `focus-visible`, `assistant-notice`). No faltaba ninguna.

### Diagnóstico: la app se ve sin estilos
Cómo llega Tailwind a la app Angular:
1. `web/tailwind.css` hace `@import "tailwindcss"` y declara `@source "../src/**/*.ts"`, `../src/**/*.html` y `../public/index.html`.
2. `npm run build:css` (CLI de Tailwind) lo compila a `public/tailwind.css`.
3. `src/styles.css` (el único `styles` de `angular.json`) hace `@import '../public/tailwind.css'`. Es decir, `ng build` NO ejecuta Tailwind: solo incrusta el `public/tailwind.css` que exista en ese momento.
4. El servidor sirve `dist/app/browser` bajo `/app/` (`server/routes/routes.ts`, `serveAngularApp`) y lo lee del disco en cada petición. La app no enlaza `/tailwind.css`.

Comprobación: tras `npm run build:css`, `public/tailwind.css` contiene las clases con corchetes de las plantillas TS (por ejemplo `.max-\[56rem\]\:static`, `.bg-\[\#4f46e5\]`, `.data-\[state\=running\]\:…`, `.group-\[\:fullscreen\]\/panel\:flex`, `.not-first\:mt-2`), y tras `npm run build:app` el `dist/app/browser/styles-*.css` las incluye también. Por tanto el pipeline `@source` → `public/tailwind.css` → `styles.css` es correcto y no hizo falta tocar `web/tailwind.css`, `src/styles.css` ni `angular.json`.

Causa más probable de la captura: un `dist/app` compilado sin ejecutar antes `npm run build:css` (por ejemplo solo `npm run build:app`, o un `dist` anterior a la migración). Con `npm start` el hook `prestart` ejecuta ambos en orden y no ocurre. Hay que ejecutar `npm run build:css && npm run build:app` (o `npm run build`) y recargar con la caché desactivada. No pude ver la captura ni el servidor en ejecución de la persona, así que esto no está confirmado en su entorno.

Causa real adicional (anterior a la migración, también en HEAD): el panel de vista previa de `content-view` no llevaba la clase `md`, que es la que activa la tipografía Markdown global (`.md h1`, `.md p`, `.md ul`, `.md table`, …; `document-viewer` sí la usa). Arreglo mínimo: añadir `md` a la clase del `<article data-testid="content-preview">`. Es solo una clase, sin cambios de lógica, texto, `data-testid` ni ARIA, y no se tocaron estilos globales.

Ruido no relacionado: `public/tailwind.css` contiene reglas basura como `.\[merge-succeeded\:\<sha\>\]` y `.\[memory\:M2\]`, generadas porque el escáner de `@source "../src/**/*.ts"` toma como candidatas cadenas entre corchetes de comentarios o textos. Son inofensivas y ya existían.

### Resultados finales del paso 8
| Comando | Resultado |
|---|---|
| `npx cucumber-js features/tailwind-component-styles.feature` | 1 scenario (1 passed), 12 steps (12 passed) |
| `npx cucumber-js features/workspace-navigation.feature` | 1 scenario (1 passed), 12 steps (12 passed) |
| specs de los 14 componentes (comando de `unit-test-instructions.md`) | `TOTAL: 172 SUCCESS` |
| `npx ng test --watch=false` | `TOTAL: 432 SUCCESS` |
| `npm run build:css` | Código 0 |
| `npm run build:app` | Código 0 (avisos previos de `@xterm/*` no ESM) |
| `npm run lint` | Código 0 |
| `npx prettier --check --end-of-line auto …` | Primera pasada: aviso solo en `terminal-view.component.ts`; tras `prettier --write` de ese archivo, `All matched files use Prettier code style!`. Después se repitieron lint (código 0) y el spec de `terminal-view` (5 de 5) |

### Riesgos visuales
- No se pudo comprobar el aspecto en un navegador; la equivalencia se apoya en los specs, en el CSS generado y en la traducción regla por regla.
- `terminal-view` en pantalla completa depende de variantes `group-[:fullscreen]/panel:…`: verificar a mano con el botón de pantalla completa.
- `.md` fija `font: 14.5px/1.6`; en la vista previa `leading-relaxed` sigue ganando para `line-height` (la capa de utilidades prevalece sobre la de componentes), así que la tipografía puede diferir mínimamente de `document-viewer`.
- `disabled:translate-none` en los botones de la terminal: el `transform: none` original no afectaba a `translate-y-px` (Tailwind v4 usa la propiedad `translate`), así que ahora un botón deshabilitado deja de desplazarse al pulsarlo.

## Paso 9: controles del workspace con el sistema visual de la app (completo)

### Archivos
- `src/app/workspace/tools-panel/tools-panel.component.ts`, `block-actions/block-actions.component.ts`, `content-view/content-view.component.ts`, `editor-panel/editor-panel.component.ts`, `workspace-view/workspace-view.component.ts`.
- Specs ampliados (TDD): `tools-panel.component.spec.ts` (2 pruebas), `block-actions.component.spec.ts` (1) y `content-view.component.spec.ts` (1).

### Cambios
- `tools-panel`: `aside` con `bg-panel border-l border-border pb-24` (el espacio inferior evita que el botón flotante «Asistente IA» tape los botones del pie). Títulos `text-[11px] font-semibold uppercase tracking-widest text-dim`; `dl` en rejilla compacta; selects `w-full rounded-lg border-border bg-panel-2`; botones secundarios con el patrón `.btn` a ancho completo; «Comparar selecciones» y «Editar» (pie) primarios `bg-brand text-white`; deshabilitado `opacity-50 cursor-not-allowed`. Las clases viven en propiedades del componente (`headingClass`, `selectClass`, `buttonClass`, `primaryClass`) enlazadas con `[class]`; se eliminaron las variantes descendientes con colores fijos.
- `block-actions`: contenedor `rounded-lg border-border bg-panel`; botones compactos `rounded-md` con hover `bg-panel-2 text-brand`.
- `content-view`: el bloque de vista previa es `group`; `block-trigger` compacto a la derecha (`ml-auto w-fit`, `text-[11px] text-dim rounded-md`, `hover:text-brand hover:border-brand`) con `opacity-0` y `group-hover:`/`group-focus-within:`/`focus-visible:`/`aria-expanded:opacity-100`; en dispositivos sin hover (`[@media(hover:none)]`) permanece visible. No usa `hidden`/`invisible`, por lo que sigue siendo alcanzable con teclado.
- `editor-panel`: botones de plantilla, «Copiar», «Recargar», «Comprobar permisos» y «Cerrar» con el patrón `.btn`; «Guardar» primario.
- `workspace-view`: barra con `.btn` (`hover:bg-panel-2` en lugar de `color-mix`), buscador `bg-panel-2`, «Editar» primario.
- Sin cambios en textos, `data-testid`, ARIA, lógica ni ganchos de clase. No se tocó `web/tailwind.css`.

### Red (antes de implementar)
Comando de los 14 componentes: `Executed 176 of 176 (4 FAILED)`, `TOTAL: 4 FAILED, 172 SUCCESS` (2 de `tools-panel`, 1 de `block-actions`, 1 de `content-view`).

### Resultados
| Comando | Resultado |
|---|---|
| specs de los 14 componentes | `TOTAL: 176 SUCCESS` |
| `npx cucumber-js features/tailwind-component-styles.feature` | 1 scenario (1 passed) |
| `npx cucumber-js features/workspace-navigation.feature` | 1 scenario (1 passed) |
| `npx ng test --watch=false` | `TOTAL: 436 SUCCESS` |
| `npm run build:css` / `npm run build:app` | Código 0 |
| `npm run lint` | Código 0 |
| `npx prettier --check --end-of-line auto …` | `All matched files use Prettier code style!` (tras `prettier --write` de los archivos tocados) |
| Clases en CSS generado | `public/tailwind.css` contiene `group-focus-within:opacity-100` y `aria-expanded:opacity-100`; `dist/app/browser/styles-*.css` contiene `group-focus-within`, `aria-expanded` y `uppercase` |

### Riesgos visuales
- No se vio en navegador. Con `build:css` y `build:app` hay que reiniciar/recargar sin caché para ver el cambio.
- El disparador de bloque no lleva icono (no se comprobó qué fuente de iconos está cargada); solo texto.
- El `pb-24` del panel es una estimación de la altura del botón flotante.
- El panel de herramientas se apila en una columna estrecha: textos largos de revisiones se ajustan con `overflow-wrap:anywhere`.

## Paso 10: editor dentro del workspace y con estilos del tema (completo)

### Archivos
- `src/app/workspace/workspace-view/workspace-view.component.ts`: `<aidlc-editor-panel>` pasa de después de la rejilla `layout` a la columna central de la rejilla, con `@if (editorOpen && kind === 'markdown' && editable) { editor } @else { content-view }`. Mismas entradas, salidas y lógica de apertura/cierre.
- `src/app/workspace/editor-panel/editor-panel.component.ts`: tarjeta `rounded-xl border-border bg-panel shadow-sm`; cabecera `sticky top-14 z-10` con título y acciones (Guardar primario, Copiar, Recargar, Comprobar permisos, Cerrar) a la derecha; estado `text-dim` y error `text-red` pequeños; plantillas como chips; dos columnas `grid-cols-2 max-[56rem]:grid-cols-1` con etiquetas «Fuente»/«Previa»; `textarea` con `font-mono`, `bg-panel-2`, `border-border`, `min-h-[60vh]`; previa con `md`, `border-border`, `max-h-[60vh] overflow-auto`. `#2563eb` sustituido por `brand`. Sin cambios de textos, `data-testid`, ARIA, Escape ni guardado.
- Specs (TDD): `workspace-view.component.spec.ts` (+1) y `editor-panel.component.spec.ts` (+1).
- `content-view.component.spec.ts`: el spec «al guardar explícitamente publica la nueva revisión…» comprobaba `content-preview` con el editor aún abierto. Ahora el editor sustituye a la previa, así que cierra el editor (`editor-close`) antes de la misma aserción (la previa contiene la nueva revisión). No se debilitó ninguna aserción.

### Red (antes de implementar)
Comando de los 14 componentes: `Executed 178 of 178 (2 FAILED)`, `TOTAL: 2 FAILED, 176 SUCCESS` (los 2 specs nuevos).

### Resultados
| Comando | Resultado |
|---|---|
| specs de los 14 componentes | `TOTAL: 178 SUCCESS` |
| `npx cucumber-js features/tailwind-component-styles.feature` | 1 scenario (1 passed) |
| `npx cucumber-js features/workspace-navigation.feature` | 1 scenario (1 passed) |
| `npx ng test --watch=false` | `TOTAL: 438 SUCCESS` |
| `npm run build:css` / `npm run build:app` | Código 0 |
| `npm run lint` | Código 0 |
| `npx prettier --check --end-of-line auto …` | `All matched files use Prettier code style!` |

### Riesgos visuales
- No se vio en navegador; hay que recargar sin caché.
- Al abrir el editor, `content-view` se destruye y se recrea al cerrar: el modo de vista (Raw/Diff) y el scroll vuelven al valor por defecto.
- Con el editor abierto siguen visibles el índice y el panel de herramientas; la columna central es más estrecha que la pantalla completa, y a ≤56rem las dos columnas del editor se apilan.
- La cabecera `sticky top-14` presupone la altura de la barra del workspace (`top-0`, `min-h-14`); si esa barra crece al envolverse en pantallas estrechas, puede quedar un pequeño solape.
- La sección pasó de `p-4` a `m-4` con padding interno por bloques; el margen exterior es una estimación visual.

## Paso 11: índice del workspace, colisión de clases y jerarquía visual (completo)

### Archivos
- `src/app/workspace/outline-panel/outline-panel.component.ts` y `.spec.ts`: gancho `outline` → `workspace-outline`, encabezado «Índice», jerarquía por nivel, entrada activa (`@Input() activeSectionId` + último salto), chips de filtro con contador.
- `src/app/workspace/workspace-view/workspace-view.component.ts`: guarda `activeSectionId` en `onJump` y lo pasa al índice. La lógica de salto no cambia.

### Red (antes de implementar)
`outline-panel.component.spec.ts` (6 pruebas nuevas): 6 de 14 fallan (sin encabezado, sin `font-semibold`/`text-dim` por nivel, sin `aria-current`, nav con clase `outline`, chip sin contador).

### Colisiones auditadas
- `outline` (nav del índice): colisión real, es `outline-style: solid` en Tailwind v4. Renombrado a `workspace-outline`.
- `outline-panel` (nombre propuesto en el plan): también colisiona (`outline-{color}` con el token `--color-panel`), por eso no se usó.
- Ganchos revisados sin colisión: `workspace-filters`, `invariant-count`, `outline-empty`, `workspace-return`, `phase-toggle`, `stage-row`, `diff-refresh`, `block-trigger`, `editor-panel`, `tools-panel`, `pipeline-layout`, `document-fullscreen`, `phase-active`, `layout`, `workspace`, `tools`, `tabs`, `status`, `active`, `primary`, `muted`, `raw`, `preview`, `compact`, `expanded`.
- `btn`, `brand`, `logo`, `tag`, `toast`, `md`, `mono`, `act*`, `timing-*` no son utilidades de Tailwind: son componentes de `web/tailwind.css`.
- Utilidades de Tailwind usadas a propósito (no son ganchos): `block`, `group`, `truncate`, `sr-only`, `uppercase`, `shrink`, `grow`, `inline-flex`, `inline-grid`, `tabular-nums`, `float-left`, `box-content`, `fixed`.

### Resultados
| Comando | Resultado |
|---|---|
| 14 componentes | 184 de 184 correctas |
| `cucumber-js features/tailwind-component-styles.feature` | 1 escenario, 12 pasos correctos |
| `cucumber-js features/workspace-navigation.feature` | 1 escenario, 12 pasos correctos |
| `npx ng test --watch=false` | 444 correctas |
| `npm run build:css` / `npm run build:app` / `npm run lint` | Código 0 |
| `prettier --check --end-of-line auto …` | Sin avisos |

### Riesgos visuales
- `public/tailwind.css` aún emite `.outline{…}` y `.outline-panel{…}`, pero ya no por el gancho: Tailwind extrae `outline` de `data-testid="outline"` (que usan los tests) y de la cadena de la prueba, y `outline-panel` de `./outline-panel.component` y del selector `aidlc-outline-panel`. Ningún elemento aplica esas clases. Evitarlo exigiría `@source not inline(...)` en `web/tailwind.css`; no se tocó.
- El contador «Invariantes: N» pasó a `sr-only` (se conserva por `data-testid` y `aria-live`); el valor ahora se ve dentro del chip.
- La entrada activa solo se actualiza al saltar desde el índice o desde «ir a sección»; no sigue el scroll.
- No se vio en navegador; hay que recargar sin caché.