# Resultados de pruebas — Windows Terminal

## Revisión: pantalla completa y orden en Por revisar

El visor puede entrar y salir de pantalla completa conservando el documento. «Por revisar» indica la aprobación más reciente y el documento abierto, ordena por fecha y contiene rutas y nombres largos. En Chromium se verificó la pantalla completa nativa y su salida a 1440 px, el orden y selección, y que los nombres largos no provocan desplazamiento horizontal de la página ni de la lista a 390 px. Pasaron la compilación y 82 pruebas seleccionadas.

## Revisión: barra del visor y zoom

La barra agrupa modos, acciones y zoom con iconos Font Awesome. Se comprobó en Chromium el zoom de Markdown y código, el restablecimiento al 100 % y la ausencia de desbordamiento horizontal de la página a 390 px. La compilación y las 77 pruebas seleccionadas pasaron.

## Revisión: aviso de nuevas aprobaciones

El estado global compara las aprobaciones externas pendientes después de recibir una actualización, y muestra un aviso solo para las incorporaciones. En Chromium, desde `/app/terminal`, se simuló la llegada de una aprobación: apareció el aviso y se actualizó «Por revisar». Repetir el mismo evento no duplicó el aviso ni consultó el historial. La compilación y las 57 pruebas de aprobaciones pasaron.

## Revisión: documentos pendientes en Terminal y archivos

La pestaña «Por revisar» reutiliza la lista de aprobaciones. En Chromium con `admin-FTTH`, se abrió `nfr-design` → `u4-ticket-pantalla` → `security-design.md` en el visor Markdown de `/app/terminal`; la lectura HTTP devolvió 200. Se observó una consulta a las aprobaciones y ninguna al historial. La compilación y 81 pruebas seleccionadas pasaron.

## Revisión: documentos de aprobaciones por unidad

Se eliminó el recorte global y se agruparon los documentos por unidad. En una instancia local de prueba con `admin-FTTH`, Chromium mostró la aprobación pendiente de `nfr-design` con cuatro grupos; al abrir `u4-ticket-pantalla` y pulsar `security-design.md`, la API respondió 200 y el documento se mostró en el visor. Compilaron servidor e interfaz; pasaron 3 pruebas del recolector y 56 de la vista de aprobaciones.

## Revisión: citas de archivos en revisiones Markdown

Las rutas textuales bajo `aidlc/` o `spaces/` son navegables en el visor, incluidas las celdas de tablas y las citas con `> Sección`. Chromium abrió el `review-02.md` real de `261212-visor-interactivo`, siguió su cita hacia `intent-statement.md`, se desplazó a «Success Metrics» y volvió a la revisión. La compilación y las 77 pruebas seleccionadas pasaron.

## Revisión: enlaces de archivos en Markdown

En Chromium, un enlace relativo abrió el archivo referenciado en el mismo visor; «Volver» recuperó el documento y su posición de desplazamiento. Un enlace a un archivo ausente mostró un aviso sin abandonar el Markdown. La compilación y las 75 pruebas seleccionadas pasaron.

## Revisión: visores por formato

Terminal y archivos detecta lenguajes por extensión y usa componentes compartidos para código y JSON, y para HTML, PDF e imágenes. Markdown conserva lectura enriquecida y CSV/TSV reutilizan la tabla de documentos. Se verificó en Chromium con datos de prueba el formato de JSON y su vista original, el resaltado de Python, la vista HTML aislada, la decodificación de PNG y la carga de una URL PDF local en el visor. Pasaron la compilación de la interfaz y el servidor, 98 pruebas de interfaz seleccionadas y 13 pruebas del servicio de archivos.

## Revisión: espacio disponible y lectura Markdown

En Chromium a 1440 × 900, la vista ocupó 1440 px de ancho y llegó hasta el borde inferior del área visible, con desplazamiento dentro del visor. A 390 px, la lista y el visor se apilaron sin desbordamiento horizontal. Un archivo Markdown real abrió con encabezados renderizados y se alternó entre Lectura y Código fuente. La compilación y las 23 pruebas específicas pasaron.

## Revisión visual de Terminal y archivos

Se comparó la captura de referencia con la aplicación real y se ajustaron el ancho del contenido, la tarjeta de lanzamiento, la densidad de la lista y el visor con números de línea. Chromium confirmó un panel centrado con 768 px de ancho útil a 1440 px de ventana, dos columnas en escritorio y paneles apilados sin desbordamiento horizontal de la página a 390 px. Se probó el filtro seleccionando CSS y abriendo `styles.css`; el visor mostró el tipo correspondiente. Compilación y 22/22 pruebas específicas correctas.

## Revisión: identificación de tipos

La lista y el visor muestran el tipo inferido por nombre o extensión. El buscador filtra por nombre, ruta o tipo sin solicitudes adicionales. Se verificó en Chrome Headless que buscar `css` encuentra `estilos.CSS` y que al seleccionarlo el visor muestra `CSS`. Compilación correcta y 22/22 pruebas de la vista y sus modelos.

## Revisión: terminal externa y visor de archivos

Se retiró la consola Angular y quedaron los accesos a Windows Terminal. La lista combina cambios pendientes de Git del proyecto activo con las ediciones ya notificadas. En Chromium con Playwright se seleccionó otro archivo real y se comprobó su vista de contenido: lista y visor quedaron lado a lado a 1280 px y apilados a 420 px, sin desbordamiento horizontal ni peticiones de consola PTY. Se actualizó el escenario que esperaba la consola embebida.

Tras la revisión: compilación Angular y servidor correctas; 109/109 pruebas Node (88,67 % de líneas), 470/470 pruebas Chrome Headless (91,29 % de líneas) y 149/149 escenarios Cucumber. Los recuentos anteriores de abajo documentan la prueba nativa inicial de lanzamiento.

| Comando | Resultado |
|---|---|
| `npm run build:server`, `npm run build:app`, `npm run build:css` | Éxito; Angular conserva advertencias de plantilla documental y módulos CommonJS de xterm. |
| `npm run lint`, `npm run format:check` | Éxito; Prettier pasó tras corregir dos líneas con sangría incorrecta en la prueba de aprobaciones. |
| `node --test server/tests/windows-terminal.test.js` | 8/8, 0 fallos, 0 omitidas. |
| `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts --reporters=dots` | 15/15 en Chrome Headless. |
| `npx cucumber-js features/windows-terminal.feature` | 9/9 escenarios, 128/128 pasos. |
| `npm run test:bdd` | 149/149 escenarios, 2187/2187 pasos. |
| `npm run test:server:coverage -- --test-reporter=dot` | Código 0; 109/109, 0 omitidas, 88,92 % de líneas. |
| `npx ng test --watch=false --browsers=ChromeHeadless --code-coverage --reporters=dots` con `CI=true` | Código 0; 474/474, 90,03 % de líneas. |

## Target Verification Matrix

| Objetivo | Evidencia y valor observado | Etapa | Veredicto |
|---|---|---|---|
| FR1 | Chromium con Playwright: dos clics en «Nueva ventana», dos HTTP 204 y dos ventanas nativas nuevas (UI Automation). | Build and Test | Met |
| FR2 | Sin ventanas al inicio, «Nueva pestaña» creó una ventana con una pestaña. Tras abrir dos ventanas más, agregó una segunda pestaña a la última; las otras conservaron una. Chromium + UI Automation. | Build and Test | Met |
| FR3 | El prompt nativo de PowerShell coincidió con el proyecto activo `admin-FTTH`, cuya ruta contiene espacios; los escenarios Cucumber verifican el cambio de proyecto. | Build and Test | Met |
| FR4 | Node y Cucumber verificaron indisponibilidad, alias ausente y errores del proceso; Angular verifica el aviso al usuario. | Build and Test | Met |
| NFR1 | Node y Cucumber confirmaron origen local, loopback y token, y rechazaron campos adicionales o modo no permitido. | Build and Test | Met |
| NFR2 | El navegador registró cuatro POST al lanzador y ninguno a `/api/agent/input` durante el smoke en puerto 5611. Las tres ventanas siguieron presentes después de abandonar la página y detener completamente la instancia temporal. | Build and Test | Met |
| Cobertura servidor y Angular ≥ 80 % | 88,92 % y 90,03 % respectivamente, en las suites completas. | Build and Test | Met |
| CI Pipeline | El plan no ejecuta una etapa CI Pipeline; los chequeos de compilación, pruebas y estilo se ejecutaron localmente. | ci-pipeline | N/A |
