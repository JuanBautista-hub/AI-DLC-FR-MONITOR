# Resumen de implementación — Windows Terminal

## Cambios

| Archivo | Cambio |
| --- | --- |
| `server/services/windows-terminal.ts` | Lanzamiento nativo con un adaptador de proceso inyectable. `-w new` solicita otra ventana y `-w 0` delega en Windows Terminal la selección de su ventana usada más recientemente o la creación de la primera. No se especifican perfil ni comando. |
| `server/routes/windows-terminal-routes.ts`, `server/routes/routes.ts` | `POST /api/windows-terminal` exige conexión loopback, origen explícito del visor y `x-viewer-token`. Lee `config.projectRoot` al atender cada solicitud y solo admite un cuerpo con `mode: "window"` o `mode: "tab"`, sin parámetros de consulta. Responde `204` si se acepta el lanzamiento y RFC 9457 si falla. |
| `src/app/terminal/terminal-view/terminal-view.component.ts` | Añade «Nueva ventana» y «Nueva pestaña», bloquea ambos botones mientras se procesa la solicitud y muestra el error externo sin alterar la terminal embebida. |
| `features/windows-terminal.feature`, `features/steps/windows-terminal.steps.ts` | Escenarios en español contra HTTP local, simulando el proceso nativo. |
| `server/tests/windows-terminal.test.js`, `src/app/terminal/terminal-view/terminal-view.component.spec.ts` | Pruebas de argumentos, autorización, fallos de inicio, estados de los botones y ausencia de llamadas a la PTY desde estas acciones. |

El lanzador funciona solo en un anfitrión Windows. Usa rutas absolutas: primero `%LOCALAPPDATA%\Microsoft\WindowsApps\wt.exe`; si el alias no existe, intenta `%ProgramFiles%\Windows Terminal\wt.exe` si la variable contiene una raíz absoluta válida. No busca en `PATH` ni toma el directorio del proyecto como directorio de trabajo del lanzador. La raíz se pasa en un único argumento, incluidos los espacios; se rechaza el punto y coma porque `wt.exe` puede interpretarlo como separador de comandos.

El lanzador no usa shell ni conecta los flujos de E/S al monitor. Observa durante un máximo de 750 ms un fallo de creación o una salida temprana distinta de cero. No espera a que se cierre la sesión ni controla su ciclo de vida. El `204` confirma la aceptación del intento, no que se haya renderizado una ventana; un fallo posterior a ese intervalo no se puede devolver al navegador. No se cambiaron la PTY, la persistencia, las dependencias ni la configuración de CI en este plan.

## Evidencia automatizada

Se escribieron primero los escenarios BDD y luego las pruebas unitarias, antes del código de servidor y Angular. La ejecución inicial de Node y Cucumber falló porque el módulo nuevo aún no existía; en Angular fallaron los cuatro casos nuevos porque todavía no estaban los controles y pasaron los 11 anteriores.

| Comando | Línea base | Resultado final |
| --- | --- | --- |
| `npm run build:server` | Correcto | Correcto |
| `$env:CI='true'; npm run build:app` | Correcto | Correcto, con los avisos previos NG8102 y CommonJS de xterm |
| `node --test server/tests/windows-terminal.test.js` | Archivo nuevo | 8/8 |
| `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts` | 11/11 (con `CI=true`) | 15/15 |
| `npx cucumber-js features/windows-terminal.feature` | Archivo nuevo | 9/9 escenarios, 128/128 pasos |
| `npm run test:server -- --test-reporter=dot` (base); `node --test --test-reporter=dot "server/**/*.test.js"` (final, tras compilar) | 101/101 | 109/109 |
| `$env:CI='true'; npx ng test --watch=false --browsers=ChromeHeadless` (base; se añadió `--reporters=dots` en la final) | 470/470 | 474/474 |
| `npm run test:bdd` | 140/140 escenarios | 149/149 escenarios |
| `npm run lint` | Correcto | Correcto |
| `npm run format:check` | Fallo preexistente en `src/app/approvals/approvals-view/approvals-view.component.spec.ts` | El mismo fallo; Prettier pasó en los siete archivos TS/JS nombrados por el plan |

La comprobación del piso global del 80 % de líneas en Angular y servidor queda en Build and Test, con las suites completas. No se regeneraron los informes de cobertura para esta etapa.

## Verificación nativa pendiente (Build and Test)

No se abrieron ventanas de Windows Terminal en esta etapa: no se verificó que el escritorio estuviera aislado y el caso sin ventanas no debe requerir cerrar ninguna sesión de la persona. Las pruebas automatizadas no sustituyen esta comprobación:

1. En un escritorio Windows de prueba, desde el monitor con una raíz que contenga espacios, pulsar «Nueva ventana» dos veces y confirmar que aparecen dos ventanas independientes con el perfil predeterminado. En PowerShell, verificar la carpeta con `Get-Location`.
2. Pulsar «Nueva pestaña» y comprobar que se abre en la última ventana usada. Cambiar el proyecto activo y verificar con `Get-Location` que la siguiente sesión comienza en la nueva raíz.
3. Con Windows Terminal cerrado en el entorno aislado, pulsar «Nueva pestaña» y comprobar que aparece una ventana con su primera pestaña.
4. Conservar el registro de red del monitor, escribir y usar la rueda en la sesión externa, y confirmar que no aparece ningún `POST /api/agent/input`. Recargar y cerrar la pestaña del monitor y comprobar que la sesión externa se mantiene abierta.
