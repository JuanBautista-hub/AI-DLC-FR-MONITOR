## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T01:44:40Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | server/services/terminal-files.ts > write, líneas 63–66; src/app/terminal/terminal-view/terminal-view.component.ts > open y save, líneas 318–343 | Si el agente elimina o renombra el original durante la edición, la comprobación devuelve 404. El panel solo trata 409 como conflicto de guardado y ni siquiera ofrece guardar una copia. El servidor también exige leer el original para crearla. El borrador queda sin salida de guardado en el panel (FR4–FR5). | Tratar la desaparición de un original previamente abierto como conflicto, conservar el borrador y permitir copiarlo a otro destino validado sin recrear el original. Probar el caso al guardar y al cambiar de archivo. | Resolved (reviewer) |
| R-02 | Major | server/services/session-edits.ts > start y list, líneas 8–23; server/adapters/pty-adapter.ts > línea 35 | El historial pertenece al proceso de terminal y solo distingue la raíz del proyecto. Volver a iniciar la terminal borra las ediciones aunque siga abierto el mismo espacio de trabajo; cambiar de intent en la misma raíz no separa los historiales (FR1). | Vincular el historial a la sesión de espacio de trabajo e intent. Rotar la clave de la terminal sin borrar la lista y probar la continuidad al reiniciar la terminal y el aislamiento al cambiar de intent. | Resolved (reviewer) |
| R-03 | Major | src/app/terminal/terminal-view/terminal-view.component.ts > ngOnInit, líneas 443–454; server/services/session-edits.ts > record, líneas 17–20 | El evento del observador solo recarga el archivo visible. Si el agente editó A y después B, y se vuelve a modificar A en disco, la lista sigue mostrando B primero. El orden refleja la recepción de avisos de OpenCode, no la última modificación exigida por FR1. | Actualizar las fechas y el orden de los archivos ya atribuidos al agente al recibir cambios del observador, sin añadir archivos de terceros. Verificar en una prueba de integración que el panel refleja el cambio en menos de un segundo. | Unresolved |
| R-04 | Major | server/adapters/pty-adapter.ts > OPENCODE_CONFIG_CONTENT, línea 34 | Si la terminal hereda una configuración de OpenCode que no incluye el complemento, el adaptador omite su registro. La única fuente de ediciones queda inactiva y el panel muestra «Sin ediciones notificadas» incluso cuando el agente modifica archivos (FR1). | Incorporar el complemento sin perder la configuración existente ni duplicarlo. Si no se puede activar, comunicarlo en el panel. Probar el recorrido desde una edición de OpenCode hasta la lista con configuración previa. | Resolved (reviewer) |
| R-05 | Major | server/services/terminal-files.ts > write, líneas 86–102; src/app/terminal/terminal-view/terminal-view.component.ts > save y saveCopy, líneas 348–369 | Si el agente vuelve a escribir el destino después del reemplazo pero antes de `return read(target)`, el servidor devuelve como éxito el texto del agente. `e.load` sustituye el borrador y lo marca como guardado, incluso si la persona estaba guardando una copia (FR4–FR5). | Comparar la lectura final con el contenido enviado antes de confirmar el guardado. Si difiere, devolver conflicto, conservar el borrador y no navegar. Probar una escritura externa entre el reemplazo y la lectura final tanto para el original como para la copia. | New |

> R-01 Reviewer note: `open` y `save` ofrecen copiar ante 404. `terminalFiles.write` admite un origen desaparecido para la copia, valida el destino y rechaza recrear el original.

> R-02 Reviewer note: `sessionEdits.start` rota la clave sin borrar el historial de la misma raíz. `editContext` distingue espacio e intent y `/api/root` reinicia los historiales. Pasaron las pruebas de continuidad y aislamiento.

> R-03 Reviewer note: El servidor ya reordena solo rutas atribuidas, pero `terminal-view.component.ts:433–474` descarta eventos recibidos antes de conocer `project` y no resincroniza al reconectar. Si cambia el orden después de obtener la instantánea y antes de establecer SSE, el panel puede quedar desactualizado indefinidamente. `archivo-terminal.test.js:29–51` sustituye `store.publish`, por lo que no comprueba el panel. Sincronizar la lista al conectar y reconectar sin aplicar instantáneas antiguas sobre eventos nuevos. Medir el orden visible en menos de un segundo con SSE real.

> R-04 Reviewer note: `pluginConfig` conserva la configuración JSON, añade el complemento una sola vez y señala configuraciones incompatibles al panel. La prueba carga el complemento resultante y procesa un evento simulado por HTTP; no ejecuta el cliente OpenCode.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/archivo-terminal.feature` | 21 escenarios y 302 pasos correctos | Pasaron los escenarios focalizados. |
| `node --require tsx/cjs --require ./server/tests/coverage-redirect.cjs --test server/tests/archivo-terminal.test.js` | 12/12 | El ensayo de latencia llega hasta la publicación en el servidor. |
| `npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts` | 10/10 | Karma informó 404 en `/api/events`; no se verificó la entrega SSE real. |
| `npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-file.models.spec.ts` | 11/11 | Pasaron las pruebas del modelo. Estas ejecuciones no miden la cobertura global. |

### Summary

Se corrigieron tres de los cuatro hallazgos previos. Quedan dos riesgos para la decisión humana: perder actualizaciones al conectar el panel y descartar el borrador si otra escritura se intercala al confirmar el guardado.
