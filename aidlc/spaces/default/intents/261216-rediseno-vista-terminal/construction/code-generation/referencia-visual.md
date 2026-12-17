# Referencia visual y ejecutor

- El comando acotado de `unit-test-instructions.md` se ejecutó en ChromeHeadless 159: 29 pruebas correctas.
- El árbol ya contenía cambios en el componente y sus pruebas cuando se retomó el trabajo. No hay una medición anterior verificable del mismo archivo y viewport; no es posible atribuir una medición actual a la vista anterior al rediseño sin sobrescribir cambios existentes.
- Por tanto, la comparación cuantitativa antes/después de FR9 queda sin verificar; fue sustituida por el criterio absoluto aprobado por la persona el 17 de diciembre de 2026 (véase «FR9: criterio sustituto aprobado (17 de diciembre de 2026)»). No se ha utilizado ni alterado el proyecto seleccionado de otra instancia.

## Comprobación del estado interrumpido

- Pipeline: 9 de 11 pruebas pasan; fallan la selección automática de la etapa activa y el cierre al seleccionar otra etapa. El fixture y los estilos todavía requieren la corrección prevista en el paso 3.
- `npx cucumber-js features/tailwind-component-styles.feature`: falla el escenario de estilos por declaraciones CSS en los tres componentes identificados en el plan.
- Los pasos permanecen sin marcar: la referencia cuantitativa no está disponible y no se ha comprobado que los demás pasos estén completos, incluida la escritura previa de escenarios BDD.

## Avance posterior

- Pipeline: tras corregir el fixture, 11 de 11 pruebas pasan. Aprobaciones: 8 de 8 pasan. El escenario de estilos pasa.
- Terminal: la prueba de minimizar actividad falló inicialmente por ausencia del control (`Cannot read properties of null (reading 'getAttribute')`); tras implementarlo, pasan 30 de 30 pruebas acotadas.
- `features/rediseno-terminal.feature` contiene nueve escenarios nuevos, pero sus 27 pasos aún no tienen definiciones: Cucumber devuelve 9 escenarios `undefined`. No se considera completo el paso 2.
- Los pasos funcionales restantes, la ejecución de suites completas y la comparación visual siguen pendientes.

## Protección adicional de borradores

- El escenario BDD «Proteger un borrador al cambiar o cerrar» ya tiene definiciones y pasa; los otros ocho escenarios todavía requieren definiciones.
- Se añadió aviso `beforeunload` para borradores y confirmación ante un cambio de proyecto detectado en la actualización. Las pruebas se escribieron antes: la primera ejecución detectó la ausencia de aviso y Karma informó además `Some of your tests did a full page reload!` por despachar el evento global; la prueba se cambió para invocar el manejador directamente. La prueba de cambio de proyecto también falló antes de la corrección. Después pasan 32 de 32 pruebas acotadas.
- La protección de navegación entre rutas de Angular, las pestañas y los demás casos del plan todavía no están completos. La confirmación al detectar el cambio ocurre después de que el servidor haya cambiado de proyecto; si se cancela, el borrador permanece visible, pero el servidor rechaza operaciones asociadas al proyecto anterior.

## Avance de pestañas

- Se implementaron pestañas únicas por ruta, selección y cierre. La prueba de interfaz falló inicialmente porque no existían pestañas; después de implementar la vista, pasa.
- Hay cobertura de cancelación, error de guardado y guardado exitoso al cerrar la pestaña activa, y una prueba BDD del modelo de pestañas. El comando acotado de terminal pasa 36 de 36 pruebas.
- El paso 5 no se marca terminado: faltan más pruebas de conflicto, descarte, continuidad y navegación de proyecto. Los demás escenarios BDD sin definiciones y las suites completas siguen pendientes.

## Avance de controles y conflicto

- Se dispusieron actividad y terminal en una franja adaptable y se agregó un selector desplegable accesible. La prueba del selector falló antes de implementarlo y después pasó.
- Se probó el cierre con conflicto externo, cancelación y descarte: el borrador permanece al cancelar y no se ofrece sobrescribir el archivo externo. El comando acotado pasa 38 de 38 pruebas.
- `npx cucumber-js features/rediseno-terminal.feature`: 2 escenarios pasan y 7 siguen sin definiciones; no se considera completo el paso 2.
- `npm run lint` y `npm run build:app` pasan; la compilación informa NG8102 en `document-content.component.ts`. `npm run format:check` falla por 20 archivos informados por Prettier fuera del alcance de esta corrección; no se reformatearon masivamente.

## Ajuste de la franja de agentes

- Se inspeccionó la maqueta `Aidl-view`, tablero `Terminal — propuesta compacta`: presenta una sola franja, contador, control de despliegue y terminal en la misma fila.
- La instancia disponible en `127.0.0.1:5600` tenía seleccionado otro proyecto. A 1440 × 900 se observó allí una sección de agentes de 692 × 320 px expandida; no es una referencia comparable del archivo largo del proyecto de este intent y no se modificó la selección de proyecto.
- La prueba nueva de resumen minimizado y contador falló antes del cambio. Después del ajuste pasan 43 pruebas acotadas. Los nueve escenarios BDD pasan; varios ejecutan suites Angular en vez de comprobar directamente el navegador.
- No se ha contrastado visualmente la aplicación compilada después del cambio ni medido el mismo archivo antes y después. FR9 y la comparación visual del paso 4 permanecen pendientes.

## Nueva verificación del ejecutor

- El comando acotado indicado en `unit-test-instructions.md` se ejecutó nuevamente en ChromeHeadless 159: 43 de 43 pruebas pasan.
- La instancia disponible en `127.0.0.1:5600`, consultada sin cambiar su proyecto, continúa mostrando un proyecto ajeno. A 1440 × 900 se observa la franja con «Mostrar actividad», «Windows Terminal», «Sesión externa», ruta en otra línea y controles textuales. No constituye una referencia reproducible del mismo archivo largo del intent.
- La medición anterior al rediseño sigue sin estar disponible; no se marca el paso 1 ni se atribuye esa observación a una comparación antes/después.

## Ajuste solicitado de la franja

- Se añadieron primero un escenario BDD y pruebas de estructura y nombres accesibles. La ejecución inicial produjo tres fallos: faltaban el contenedor esperado, el nombre accesible de copiar y el control de icono de actividad.
- Tras el ajuste, pasan 44 de 44 pruebas acotadas de terminal, 11 de 11 de Pipeline, 10 escenarios de `rediseno-terminal.feature` y el escenario de estilos. Los pasos BDD de interfaz ejecutan suites Angular; no sustituyen la comprobación visual en navegador.
- La franja incorpora separador, ruta truncable, controles de icono y menús desplegables; se mantienen los avisos y errores. Se generó CSS con `npm run build:css`.
- Quedan pendientes la comparación visual efectiva con Penpot, la referencia de FR9 y las verificaciones completas; no se ha cambiado el proyecto seleccionado de la otra instancia.
- `npm run lint` y `npm run build:app` pasan; este último mantiene el aviso previo NG8102 en `document-content.component.ts`. `npm run format:check` falla por 20 archivos existentes; no se reformatearon cambios ajenos.

## Contraste con Penpot conectado

- Tablero actual: franja exterior x=12, y=66, alto=38; terminal a la derecha, ruta en y=117 y archivos x=24, y=133. El texto «Cambiar Espacio Trabajo» de la maqueta se sustituyó por el icono solicitado.
- En navegador aislado a 1440 × 900, sin cambiar el proyecto seleccionado: contenido interior de franja x=13, y=67, alto=38; fila de ruta y=106, alto=27; archivos x=24, y=133. La diferencia de 1 px de la franja corresponde al borde exterior. La terminal se observó en el extremo derecho. Se comprobó geometría, no una comparación de píxeles ni de tipografía completa.
- A 375 × 812 el ancho de documento fue 375 px; los controles de cambio y terminal permanecieron dentro del viewport y la franja se distribuyó en varias líneas. Se abrió el modal, el foco inicial quedó en Cancelar y Escape lo cerró sin navegar. Tras el cierre no se confirmó la restitución del foco al botón: requiere revisión adicional.
- Primero se agregó el escenario y la prueba estructural; esta falló por la ruta en la franja. Después `npx cucumber-js features/rediseno-terminal.feature` pasó 13 escenarios y 169 pasos. `npm run lint`, `npm run build:css` y `npm run build:app` pasaron; persiste el aviso NG8102. La comparación cuantitativa anterior/posterior de FR9 sigue imposible por falta de referencia equivalente.
- La prueba de restitución de foco falló inicialmente; se corrigió cerrando el diálogo nativo antes de retirar el componente. El escenario BDD volvió a pasar con la prueba Angular de foco; no se repitió la interacción manual después de esa corrección.

## Ciclo de corrección (17 de diciembre de 2026)

### Protección de borradores y cambio de proyecto

- `refreshOverview` limpia de forma atómica archivo, editor, edición, pestañas, contexto y referencias cuando cambia el proyecto, aunque `editContext` coincida y aunque la ruta se repita; las pruebas cubren ruta ausente y ruta homónima en el proyecto nuevo, verificando que el contenido anterior no se conserva antes de leer el nuevo.
- Si se rechaza un cambio externo de proyecto con un borrador, se persiste una copia local en `localStorage` (`aidlc-viewer:unsaved-draft`) con proyecto, ruta, contenido, base y versión. La interfaz anuncia la copia y ofrece «Copiar borrador» y «Descartar copia local»; avisa si falla el portapapeles o el almacenamiento local. Al volver al proyecto anterior la copia se restaura como borrador en memoria (sin sobrescribir el disco) y **se conserva en `localStorage` hasta guardar, descartar o confirmar**, para que una recarga la siga recuperando; se limpia al guardar, descartar explícitamente o confirmar una salida/cambio que descarta cambios. No se añadieron endpoints ni cambios de API: las operaciones contra el proyecto anterior siguen rechazándose en servidor, por lo que la recuperación efectiva es la copia local, el portapapeles y el retorno al proyecto anterior.
- Pruebas: `terminal-view.component.spec.ts` (cambio con igual `editContext`, ruta ausente y ruta homónima; persistencia, restauración y recarga, descarte explícito, fallo de almacenamiento y de portapapeles, confirmación, y carreras de lectura/guardado pendientes al cambiar de proyecto) y `terminal-file.models.spec.ts` (serialización y validación).

### Actividad histórica y detalle desplazable

- El resumen minimizado muestra «N con actividad histórica» (y «Cargando actividad histórica…» / «Error de actividad histórica»); el detalle conserva el aviso de que la auditoría no confirma si los agentes siguen ejecutándose.
- El detalle limita su altura a `min(60vh, 24rem)` con `overflow-y: auto` y es enfocable (`tabindex="0"`).
- Verificación real en Chromium (Playwright MCP, servidor propio en `127.0.0.1:5610` con este proyecto, sin tocar la selección de proyecto de la instancia 5600): a 1440×400 el detalle mostró `max-height: 240px`, `clientHeight: 238`, `scrollHeight: 360`; tras enfocar el detalle y pulsar PageDown, `scrollTop` pasó de 0 a 122 px. A 1440×900, `max-height: 384px`.

### Teclado, foco y geometría real

- En Chromium real sobre el build servido en 5610 (1440×900): con foco en «Cambiar espacio de trabajo», Enter abrió el diálogo con foco en «Cancelar»; Escape lo cerró y devolvió el foco al botón de cambio, sin navegar ni tocar el borrador.
- Con «Copiar ruta» enfocado y activado con Enter se mostró «Ruta copiada.»; «Abrir terminal» con Enter abrió el menú (Nueva ventana y Nueva pestaña visibles) y Enter lo cerró; «Mostrar actividad» con Enter abrió el detalle y «Minimizar actividad» lo cerró conservando el foco. Los controles de icono son `<button type="button">` con `aria-label` y reciben foco.
- Geometría medida en el proyecto propio a 1440×900: cabecera 0–60; fila superior x=12, y=66, 1416×40 (franja interior x=13, y=67, 1414×38); fila de ruta x=12, y=106, alto 27; área de archivos x=24, y=133, 1392×751. Coincide con la geometría de la maqueta registrada antes (franja y=66 alto 38, archivos y=133).
- A 375×812: `scrollWidth=375` igual a `innerWidth=375`; «Cambiar espacio de trabajo» x=21–54, «Abrir terminal» x=321–354 y «Copiar ruta» x=314–347 quedaron dentro del viewport; la franja se distribuyó en varias líneas (alto 132).

### Pruebas BDD por escenario

- Los tres escenarios de modelo (pestañas, protección de edición y Markdown) ejecutan aserciones directas en Node.
- Los diez escenarios de interfaz apuntan cada uno a un spec de aceptación propio en `src/app/terminal/terminal-view/acceptance/`, con exactamente una prueba ChromeHeadless que prepara el estado, ejecuta la interacción y comprueba el resultado. El `Then` exige `TOTAL: 1 SUCCESS` exacto y ausencia de FAILED/SKIPPED/PENDING. El escenario de desplazamiento usa `scripts/karma.terminal-desktop.conf.cjs` y exige además la marca `FR9 escritorio:` emitida por la prueba, que confirma que el tramo de escritorio se ejecutó (viewport 1407×748, workspace 1347×695, área visible 486 px). Cucumber sigue orquestando Karma, no conduce el navegador paso a paso; cada escenario tiene su spec dedicado en lugar de compartir una suite genérica.
- Pruebas BDD de la carpeta: `features/rediseno-terminal.feature` (13 escenarios) y `features/steps/rediseno-terminal.steps.ts`; el comando completo `npx cucumber-js` pasa 168 escenarios y 2446 pasos.

### FR9: criterio sustituto aprobado (17 de diciembre de 2026)

- No existe una referencia histórica equivalente al estado anterior al rediseño: el árbol ya contenía cambios al retomarse, `git show HEAD:` no contiene la vista ni los componentes actuales, y la instancia de `127.0.0.1:5600` tenía seleccionado otro proyecto, que no se modificó. No se inventa una medición «antes»; la comparación relativa «mayor que antes» no se realizó ni se simula.
- **La persona aprobó explícitamente el 17 de diciembre de 2026 el criterio absoluto siguiente como sustituto verificable de la comparación histórica de FR9:** con ChromeHeadlessDesktop (ventana 1440×900; viewport resultante 1407×748) o viewport equivalente de escritorio, archivo Markdown de ≥ 200 secciones y actividad minimizada: (a) el panel de archivos comienza en y ≤ 133 px y la franja superior mide ≤ 40 px de alto; (b) el área visible del documento es ≥ 480 px y el panel de archivos ≥ 384 px; (c) la página tiene `scrollHeight > innerHeight` y al hacer `scrollTo` al final el workspace asciende; (d) el contenedor de lectura llega al final con `scrollTop + clientHeight >= scrollHeight - 1` y el último bloque es visible; (e) el contenedor de lectura y los controles de icono son enfocables y activables por teclado.
- **Evidencia verificada que satisface el criterio aprobado:**
  - (a) Geometría medida en navegador real a 1440×900: el área de archivos comienza en y=133 y la franja interior mide 38 px de alto (fila superior 40 px); ruta a y=106, alto 27; archivos x=24, y=133, 1392×751.
  - (b) En el perfil de escritorio (viewport 1407×748, `scripts/karma.terminal-desktop.conf.cjs`) con Markdown de 220 secciones, la prueba emite `FR9 escritorio: viewport=1407x748, workspace=1347x695, areaVisible=486px`: área visible 486 px ≥ 480 y panel 695 px ≥ 384.
  - (c) y (d) La misma prueba de `acceptance/page-document-scroll.spec.ts` comprueba `scrollTo` al final con `window.scrollY > 0` y ascenso del workspace, `scrollHeight > clientHeight`, `scrollTop + clientHeight >= scrollHeight - 1` y último bloque dentro del viewport con tolerancia de 1 px; el escenario BDD exige la marca `FR9 escritorio:` para acreditar que ese tramo de escritorio se ejecutó.
  - (e) Verificación real en Chromium: el contenedor de lectura tiene `tabindex="0"` y recibe foco; «Copiar ruta» con Enter mostró «Ruta copiada.»; «Cambiar espacio de trabajo» con Enter abrió el modal con foco en Cancelar y Escape lo cerró devolviendo el foco; «Abrir terminal» y «Mostrar/Minimizar actividad» se activaron con Enter. Geometría sin desbordamiento horizontal a 375×812 (`scrollWidth=innerWidth=375`). Las pruebas de aceptación de controles y modal cubren nombres accesibles y foco.
- Con esta aprobación, FR9 se considera satisfecho mediante el criterio sustituto aprobado y no mediante una comparación histórica inexistente.
