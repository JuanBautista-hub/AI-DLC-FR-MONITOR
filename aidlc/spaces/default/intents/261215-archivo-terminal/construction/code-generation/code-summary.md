# Archivos encima de la terminal

El visor y el espacio de trabajo comparten la última selección mediante `src/app/document/services/selected-document.service.ts`. Se modificaron `document-viewer.component.ts`, `workspace-view.component.ts` y `src/app/terminal/terminal-view/terminal-view.component.ts`; el modelo `terminal-file.models.ts` controla las decisiones de edición. Al abrir, se prioriza la selección y luego la edición más reciente. El panel permite editar, copiar ruta, consultar al asistente y resolver conflictos.

`server/routes/routes.ts`, `workspace-routes.ts` y `terminal-file-routes.ts` conectan el proyecto activo con `server/services/terminal-files.ts`: texto UTF-8 hasta 512 KiB, exclusiones, control de versión y confirmación de copia. La escritura de la terminal admite más tipos de texto que la del visor Markdown. La comprobación previa al reemplazo no equivale a un bloqueo del sistema de archivos frente a escritores externos simultáneos.

`server/adapters/pty-adapter.ts`, `scripts/terminal-edits.mjs` y `server/services/session-edits.ts` reciben `file.edited` de OpenCode en la terminal integrada. La clave rota al reiniciar la terminal y se conserva el historial por espacio e intent activo. `server/services/edit-observer.ts` y `watcher.ts` actualizan fechas y orden para las rutas atribuidas. La configuración JSON previa conserva sus complementos; se avisa al detectar una configuración incompatible. La clave de notificación está disponible para procesos locales de la terminal. El editor permite rescatar el borrador como copia ante un 404 sin recrear el original.

Tras los cambios pasaron 140 escenarios globales, 101 pruebas del servidor, 21 pruebas Angular focalizadas, `build:server`, lint y Prettier sobre los archivos revisados. El ensayo con evento simulado de OpenCode, complemento real, HTTP local y archivos en disco verificó menos de un segundo hasta la publicación del nuevo orden. No midió el renderizado en navegador ni ejecutó el cliente real de OpenCode.

## Comprobaciones locales anteriores a las correcciones (cobertura pendiente de volver a medir)

- `features/archivo-terminal.feature` y `features/steps/archivo-terminal.steps.ts`: 19 escenarios nuevos; 138/138 globales. Prueban modelos y operaciones de disco; no sustituyen una sesión interactiva.
- `server/tests/archivo-terminal.test.js`: 8 pruebas nuevas; 97/97 globales, 88,30 % de líneas.
- Pruebas de selección, modelo y componente Angular: 466/466 globales, 89,99 % de líneas. Incluyen un conflicto HTTP simulado y conservación del borrador.
- Compilaciones de Angular y servidor y ESLint correctos. `npm run format:check:all` falla en 21 archivos ajenos al cambio, `npm run format:check` en 6 de ellos. No se ejecutó CI remoto. La cobertura local regeneró informes bajo `coverage/`.
- Se ejecutaron las pruebas nuevas escritas. El trabajo se completó en la conversación tras dos intentos parciales; algunas definiciones BDD se terminaron después de la implementación de servicios.

## Resincronización del panel (R-03)

El panel vuelve a consultar `/api/overview` al abrir o reabrir la conexión de eventos. Ignora respuestas tardías si ya recibió una actualización más reciente y conserva el borrador activo. La prueba de regresión falló antes del cambio por no efectuar la consulta, y después pasó en Chrome Headless. El ensayo en Chromium con respuestas controladas comprobó la actualización visible al abrir el flujo en 17 ms. La compilación Angular pasó. El riesgo de guardado simultáneo (R-05) continúa abierto.
