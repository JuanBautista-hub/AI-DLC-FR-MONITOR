# Resumen de implementación

## Cambios

- Terminal y archivos: franja superior compacta con actividad histórica desplegable/minimizable, contador que identifica la actividad como histórica también minimizado («N con actividad histórica»), detalle con altura limitada (`min(60vh, 24rem)`), desplazamiento interno y foco por teclado; controles de icono accesibles para copiar ruta, abrir el menú de terminal (nueva ventana / nueva pestaña con errores visibles) y cambiar de espacio mediante un modal de confirmación reutilizable; ruta abreviada y su copia debajo de la franja; nombre accesible de la sección sin título ni subtítulo visibles redundantes.
- Archivos y edición: pestañas únicas por ruta, selección y cierre; lectura Markdown formateada con fuente y edición; referencias relativas, zoom, pantalla completa, acciones de IA y formatos existentes conservados; protección de cambios sin guardar al cambiar/cerrar archivo, recargar y cambiar de proyecto.
- Protección de proyecto: al detectar un cambio de proyecto se limpia atómicamente archivo, editor, pestañas, contexto de edición y referencias, aunque `editContext` coincida o la ruta se repita. Si se rechaza un cambio externo con borrador, se guarda una copia local recuperable en `localStorage` (`aidlc-viewer:unsaved-draft`), con aviso y controles para copiar o descartar la copia local y errores visibles si fallan el portapapeles o el almacenamiento. Al volver al proyecto anterior la copia se restaura como borrador sin sobrescribir el disco y **se conserva en `localStorage` hasta resolver guardar, descartar o confirmar**, de modo que una recarga no la pierde; se limpia al guardar, al descartar explícitamente o al confirmar una salida/cambio que descarta cambios.
- Concurrencia de proyecto: se añadió un contador de época de contexto que se incrementa al cambiar proyecto o token; las respuestas asíncronas de lectura, guardado, guardado como copia, recarga, referencias y cierre comprueban la época antes de aplicar archivo, pestañas o estado, y los errores de operaciones obsoletas se ignoran. Pruebas de carrera cubren una lectura pendiente y un guardado pendiente que responden después de aceptar un proyecto nuevo sin repoblar el visor.
- No se modificaron API, base de datos ni infraestructura; el servidor sigue rechazando operaciones contra el proyecto anterior tras un cambio externo.
- Base solicitada: fixture de Pipeline corregido y estilos de aprobaciones/terminal trasladados a `src/styles.css` sin alterar selectores. Se aplicó Prettier a los 20 archivos señalados por `format:check` (aprobado por la persona); en el ciclo de revisión se formatearon además `confirmation-dialog.component.ts`, `src/styles.css`, `src/app/app.routes.ts` y los archivos nuevos/modificados de terminal, BDD y el perfil de escritorio.
- Pruebas: pruebas unitarias y de aceptación en `src/app/terminal/terminal-view/` y `src/app/terminal/terminal-view/acceptance/`, perfil `scripts/karma.terminal-desktop.conf.cjs` para escritorio, y escenarios BDD en `features/rediseno-terminal.feature` con `features/steps/rediseno-terminal.steps.ts`.

## Resultados (17 de diciembre de 2026, Windows, ChromeHeadless 159)

- Angular, suite completa con cobertura: **524/524 pruebas**; líneas **89,83 %** (2661/2962), sentencias 86,26 %, ramas 75,33 %, funciones 86,17 %; salida 0.
- Comando acotado de terminal de `unit-test-instructions.md`: **56/56 pruebas** correctas.
- Comando acotado de Pipeline: **11/11 pruebas** correctas.
- Servidor, suite completa con cobertura: **114/114 pruebas**; líneas **89,70 %**; salida 0.
- `npx cucumber-js`: **168 escenarios, 2446 pasos**, todos correctos.
- `npx cucumber-js features/rediseno-terminal.feature`: **13 escenarios, 169 pasos**, todos correctos.
- `npx cucumber-js features/tailwind-component-styles.feature`: **1 escenario, 13 pasos** correctos.
- `npm run lint`: salida 0. `npm run format:check`: todos los archivos del listado cumplen Prettier; la comprobación explícita de `confirmation-dialog.component.ts`, `src/styles.css`, `src/app/app.routes.ts`, terminal, pasos BDD y perfil de escritorio también pasa.
- `npm run build:css`, `npm run build:app` y `npm run build:server`: salida 0. Persiste la advertencia NG8102 en `src/app/document/document-content.component.ts:48`, anterior a este trabajo.

## Verificación real en navegador

- Playwright MCP en Chromium sobre un servidor propio (`127.0.0.1:5610`) con el proyecto de este intent, sin cambiar la selección del proyecto de la instancia 5600:
  - Con foco en «Cambiar espacio de trabajo», Enter abrió el diálogo con foco en «Cancelar»; Escape lo cerró y devolvió el foco al botón de cambio. No hubo navegación ni cambio de borrador.
  - «Copiar ruta» activado con Enter mostró «Ruta copiada.»; «Abrir terminal» con Enter abrió/cerró el menú con «Nueva ventana» y «Nueva pestaña»; «Mostrar actividad» y «Minimizar actividad» se activaron con Enter conservando el foco.
  - Detalle de actividad a 1440×400: `max-height: 240px`, `clientHeight: 238`, `scrollHeight: 360`; con el detalle enfocado, PageDown llevó `scrollTop` de 0 a 122 px. A 1440×900 el detalle abrió con `max-height: 384px`.
  - Geometría a 1440×900: fila superior x=12, y=66, 1416×40 (franja interior x=13, y=67, 1414×38); fila de ruta y=106, alto 27; archivos x=24, y=133, 1392×751. A 375×812 no hubo desbordamiento horizontal (`scrollWidth=innerWidth=375`) y los controles permanecieron dentro del viewport.
- Detalle completo en `referencia-visual.md` y `verificacion-cambio-espacio.md`.

## Limitaciones y FR9

- **FR9 (criterio sustituto aprobado el 17 de diciembre de 2026):** no existe una referencia histórica equivalente al estado anterior al rediseño; no se inventó una medición «antes» y la comparación relativa no se realizó. La persona aprobó el criterio absoluto documentado en `referencia-visual.md` como sustituto verificable, y la evidencia lo satisface: panel de archivos en y=133 px y franja interior de 38 px (≤ 40 px) medidos en Chromium a 1440×900; área visible del documento de 486 px ≥ 480 px y panel de archivos de 695 px ≥ 384 px en el perfil de escritorio (viewport 1407×748); página con scroll hasta el final y ascenso del workspace; documento con `scrollTop + clientHeight >= scrollHeight - 1` y último bloque visible; contenedor de lectura enfocable y controles de icono/modal activados por teclado con foco restituido (Enter/Escape). Detalle y aprobación en `referencia-visual.md`; prueba de escritorio en `acceptance/page-document-scroll.spec.ts`.
- **BDD de interfaz:** los diez escenarios de interfaz delegan en un spec de aceptación dedicado por escenario (una prueba ChromeHeadless que ejecuta la interacción y sus aserciones); el `Then` exige `TOTAL: 1 SUCCESS` exacto y, en desplazamiento, la marca `FR9 escritorio:` que acredita que el tramo de escritorio se ejecutó. Cucumber sigue orquestando Karma, no conduciendo el navegador paso a paso; los tres escenarios de modelo sí ejecutan aserciones directas en Node.
- **Borradores ante cambio externo de proyecto:** la recuperación efectiva es la copia local recuperable o el portapapeles/retorno al proyecto anterior; no se añadió API para impedir el cambio antes de que ocurra en el servidor. Si el almacenamiento local o el portapapeles fallan se muestra un aviso, pero la recuperación depende de copiar manualmente.
- **Penpot:** no se volvió a inspeccionar la sesión de Penpot en este ciclo; la geometría real se contrastó con los valores registrados anteriormente en `referencia-visual.md` (no es una comparación píxel a píxel).
- **Formato:** el script configurado `format:check` pasa; no se reformatearon archivos ajenos fuera del listado aprobado de 20.

## Trazabilidad por requisito

- **FR1:** franja compacta, actividad desplegable/minimizable, estado vacío/error sin impedir archivos y controles de terminal; cubierto por `acceptance/activity-history.spec.ts`, `acceptance/activity-empty-error.spec.ts`, `acceptance/compact-toolbar.spec.ts` y pruebas de `terminal-view.component.spec.ts`.
- **FR2:** actividad identificada como histórica en resumen minimizado y detalle; cubierto por `terminal-agents.component.spec.ts` y `acceptance/activity-history.spec.ts`.
- **FR3:** copia de ruta completa y selector de terminal con errores; cubierto por `acceptance/path-terminal-controls.spec.ts` y `terminal-view.component.spec.ts`.
- **FR4:** pestañas únicas, selección y cierre; cubierto por `terminal-file.models.spec.ts` y `terminal-view.component.spec.ts`.
- **FR5:** guardar, descartar, cancelar, error de guardado y conflicto; cubierto por `terminal-view.component.spec.ts` y `terminal-file.models.spec.ts`.
- **FR6:** limpieza atómica al cambiar de proyecto, cierre de pestañas, aviso al recargar, copia local recuperable que persiste hasta guardar/descartar/confirmar y descarte de respuestas asíncronas obsoletas; cubierto por `acceptance/draft-reload-project-change.spec.ts`, `terminal-view.component.spec.ts` (incluidas carreras de lectura y guardado) y `terminal-navigation.spec.ts`.
- **FR7:** Markdown formateado, fuente, edición, referencias y errores sin perder borrador; cubierto por `terminal-view.component.spec.ts` y `features/steps/rediseno-terminal.steps.ts`.
- **FR8:** edición, recarga, copia de ruta, zoom, pantalla completa, referencias, IA y formatos; cubierto por `acceptance/viewer-actions-formats.spec.ts` y `terminal-view.component.spec.ts`.
- **FR9:** `OK` según el criterio sustituto absoluto aprobado por la persona el 17 de diciembre de 2026 y documentado en `referencia-visual.md` (sin comparación histórica inventada): geometría y=133 y franja ≤ 40 px, área visible 486 px ≥ 480 px, scroll de página y documento hasta el final con último bloque visible, y foco/teclado verificados; evidencia en `acceptance/page-document-scroll.spec.ts`, `acceptance/workspace-change-dialog.spec.ts`, `acceptance/path-terminal-controls.spec.ts` y `referencia-visual.md`.
- **NFR1:** controles de icono con nombre accesible, enfocables y activados con teclado; cubierto por `acceptance/path-terminal-controls.spec.ts`, `acceptance/workspace-change-dialog.spec.ts` y comprobación real en navegador.
- **NFR2:** renderizado seguro de Markdown y referencias restringidas al proyecto; cubierto por `features/steps/rediseno-terminal.steps.ts` y `terminal-view.component.spec.ts`.
