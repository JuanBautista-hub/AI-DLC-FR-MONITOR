# Resumen de Code Generation: retorno a Terminal

## Estado

Implementación y verificaciones locales completadas el 2026-12-29. El encargo de reanudación autoriza continuar pese a los tres fallos preexistentes de formato, sin corregirlos ni rebajar controles. No se ha integrado a `main`, no se ha ejecutado CI y no se declara el gate global de calidad satisfecho.

Al reanudar, Steps 1–3 ya estaban marcados y sus archivos existían. Se continuó desde Step 4, sin reescribir el contenido aprobado ni reconstruir una versión anterior sobre el árbol de trabajo.

## Entradas

- Plan aprobado: `code-generation-plan.md`; contrato `sha256:c6a69b546356a09b08ccf269f30d453599804549e7f91fd54ab896946756c612`.
- Requisitos: `../../inception/requirements-analysis/requirements.md`, FR1–FR3 y NFR1–NFR2.
- Escaneo: `../../inception/reverse-engineering/developer-scan.md`; multiplicación SSE identificada estáticamente, saturación HTTP/1.1 no confirmada.

## Baseline antes de cambios

Cada comando se ejecutó desde la raíz por separado sobre la aplicación sin modificar:

| Comando | Resultado observado |
|---|---|
| `npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts` | 18 pruebas correctas; Karma 6.4.4 y ChromeHeadless 159 disponibles |
| `npm test` | 664 pruebas correctas |
| `npm run test:bdd` | 204 escenarios y 3113 pasos correctos |
| `npm run test:server` | Compilación correcta; 204 pruebas correctas, 0 fallidas y 0 omitidas |
| `npm run lint` | Correcto |
| `npm run format:check` | Código de salida 1: problemas de formato en tres archivos preexistentes |

Archivos señalados por Prettier, no modificados en este encargo:

- `server/routes/routes.ts`
- `src/app/app-shell/app-shell.component.ts`
- `src/app/app-shell/app-shell.component.spec.ts`

La advertencia npm sobre `always-auth` no impidió ejecutar los runners. Angular también mostró advertencias de fuentes ausentes y sanitización; el resultado final fue correcto.

## Archivos y decisiones

| Archivo | Cambio |
|---|---|
| `src/app/intents/services/shared-event-stream.ts` | Transporte puro por propietario/space, referencia a consumidores, cierre al último consumidor y al destruir, invalidación de callbacks antiguos; mensajes sin replay y reconexión nativa |
| `src/app/intents/services/viewer-data.service.ts` | Propietario root del transporte; mensajes y aperturas compartidos, errores de creación tipados y cambio de space |
| `src/app/terminal/terminal-view/terminal-view.component.ts` | Elimina EventSource privado; suscripciones con `takeUntilDestroyed`, recuperación agrupada tras finalizar overview pendiente, conserva filtrado por proyecto y manejo de borradores |
| `src/app/intents/services/viewer-data.service.spec.ts` | Llamadas independientes, liberación parcial y reapertura tras el último consumidor |
| `src/app/intents/services/shared-event-stream.spec.ts` | Concurrencia, malformados, errores recuperables, callbacks tardíos, aperturas/reconexión, ausencia de replay PTY y destrucción |
| `src/app/terminal/terminal-view/terminal-navigation.spec.ts` | Cuatro montajes con tres retornos, inyector root único y consumidores persistentes reales de actividad/aprobaciones, variantes con árbol y vacía |
| `src/app/terminal/terminal-view/terminal-view.component.spec.ts` | Ediciones por proyecto, borrador al reconectar, carga única y aislamiento de space; adapta prueba antigua que accedía al EventSource privado |
| `features/retorno-terminal.feature`, `features/steps/retorno-terminal.steps.ts` | Tres escenarios ejecutan el mismo transporte puro de producción |

Se conserva la alternativa elegida del plan: servicio root compartido, no cierre de servicios root al salir de Intents. No hay cambios a backend, contratos de eventos, controles de origen/token, componentes PTY, recordatorios dedicados ni Live. No se instalaron dependencias ni se cambiaron runners, configuración, umbrales o CI.

Se preservan los cambios previos de CodeKB/registros. No hubo commits, push, cambio de rama ni integración. No se escribe `source-manifest.json`: trabajo zero-Unit.

## Evidencia Red/Green

Comando focalizado del contrato:

```text
npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/intents/services/shared-event-stream.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
```

- Antes de modificar Terminal, 15:25 UTC: **5 fallidas, 69 correctas**. Las dos variantes de navegación registraron dos conexiones activas en vez de una y cinco creaciones acumuladas en vez de una; Terminal no recibió la edición emitida por el transporte root; el cambio de space dejó dos conexiones; la apertura produjo dos solicitudes overview simultáneas.
- La primera ejecución del doble EventSource falló por una función flecha no construible. Se corrigió el doble antes de obtener el Red funcional anterior; ese error de preparación **no cuenta como Red**.
- Después de sustituir el transporte de Terminal, el mismo comando pasó **74 pruebas** a las 15:27 UTC. Durante Green se adaptaron dos accesos antiguos a la implementación privada eliminada y se respondió una lectura de archivo que ahora se dispara correctamente por el evento compartido.
- Se añadieron después dos comprobaciones complementarias del helper (destrucción y apertura/no replay), sin cambios de producción; ambas pasan en las suites completas finales, **675 pruebas**.
- El encargo de reanudación declara Steps 2–3 completos y los archivos estaban presentes. El resumen heredado no conservaba las salidas Red del transporte/BDD previas a la interrupción; no se inventan cifras ni se atribuye a esta reanudación su ejecución test-first. El Red de Terminal sí se observó antes de su implementación.

## Verificación posterior

| Comando | Resultado observado |
|---|---|
| Comando Angular focalizado anterior | 74 correctas antes de las dos comprobaciones complementarias |
| `npx cucumber-js features/retorno-terminal.feature` | 3 escenarios, 48 pasos correctos |
| `npx ng test --watch=false --include=src/app/terminal/terminal-view/agent-terminal.component.spec.ts --include=src/app/activity/services/activity-data.service.spec.ts --include=src/app/approvals/services/approvals-data.service.spec.ts` | 19 correctas |
| `npm test` | 675 correctas en ejecución final; baseline 664 |
| `npm run test:bdd` | 207 escenarios, 3365 pasos correctos; baseline 204 escenarios |
| `npm run test:server` | 204 correctas, 0 fallidas/omitidas; igual que baseline |
| `npm run lint` | Correcto, repetido tras las últimas pruebas |
| `npm run format:check` | Falla únicamente en los mismos tres archivos preexistentes de la baseline, sin modificarlos |
| `npx ng test --watch=false --code-coverage` | 675 correctas; 4346/4917 líneas, 88.38 % según Karma |
| `npm run verify:coverage` | Correcto: 88.39 % por redondeo del verificador, mismos 4346/4917, `coverage/aidlc-viewer-app/lcov.info` |
| `npm run test:server:coverage` | 204 correctas, líneas 91.34 %, umbral 80 % efectivo |
| `npm run build:app` | Correcto; ejecutado antes de la observación real para servir el frontend actualizado |
| `npm run build:server` | Correcto |

También pasó Prettier `--check` explícito sobre los ocho archivos TypeScript de aplicación/pruebas modificados de la tabla, incluido el step BDD. Gherkin se validó al ejecutar Cucumber. No se añadieron exclusiones de cobertura. Persisten advertencias de npm `always-auth`, recursos ausentes en Karma/sanitización y NG8102 en `document-content.component.ts`; no impidieron pruebas/builds.

## Navegador real y límites

Con Playwright y CDP, contra el servidor local existente `http://127.0.0.1:5600`, tras recompilar el frontend:

1. Abrir `/app/intents`; entrar a `/app/terminal`, esperar el botón de refresco habilitado y que desaparezca «Cargando actividad histórica…».
2. Regresar a Intents mediante el enlace SPA y repetir hasta cuatro visitas a Terminal (tres retornos), sin recarga entre vistas.
3. CDP `Network.requestWillBeSent`, `responseReceived`, `loadingFailed` y `loadingFinished` registró **1 creación total de `/api/events`, máximo 1 activa y 1 activa al final**. Las cuatro visitas mostraron árbol (15, 15, 10 y 15 filas observadas) y finalizaron la carga.
4. Todas las respuestas API observadas fueron **200 y `http/1.1`**, incluidas overview, actividad, archivo y árbol. El stream de pre-construction permaneció separado. No se abrió la consola del agente ni se lanzó/detuvo un PTY o se escribieron datos mediante la UI.

La URL `/terminal` sin `/app` dio inicialmente 404; se corrigió la URL de observación. Un primer localizador buscaba «Terminal» en vez del enlace real «Archivos y terminal» y agotó su espera; el recorrido medido posterior utilizó los href reales y terminó correctamente.

No hay captura antes del cambio con saturación real ni medición de una cola bloqueada. La evidencia antes/después demuestra duplicación del transporte en pruebas controladas y funcionamiento del recorrido corregido en HTTP/1.1, **no confirma H1 como causa raíz del síntoma original**. En la regresión Angular, Intents es una ruta sustituta: se mantienen los servicios root relevantes reales y el HTTP es simulado; el recorrido con Intents completo se observó en el navegador real.

El timeout asíncrono de navegación/reconexión es de **10 segundos por caso**, no un SLA. No se probaron cortes reales de red o cambio de space en el navegador; esos casos se controlaron en unitarias. No se ejecutó CI ni integración a main. NFR1 conserva una brecha de formato global conocida y necesita verificación CI antes de integrar.

## Trazabilidad y entrega

- FR1: navegación repetida normal/vacía y observación SPA local.
- FR2: helper compartido, ViewerDataService y suscripciones de Terminal; pruebas de conexión, limpieza, reconexión y space.
- FR3: Red/Green observable de Terminal, recuentos antes/después y límites expresos.
- NFR1: suites completas, builds, lint y coberturas locales >80 %; brecha global de formato preexistente y CI pendiente, sin reducir controles.
- NFR2: pruebas PTY/actividad/aprobaciones y suite servidor verdes; backend y controles sin cambios.

Se entrega al orquestador para su revisión y gestión de gates. No se ejecutaron review, report ni transición de etapa.

## Corrección adicional: reconexión con overview pendiente (Step 9)

La evidencia anterior corresponde a la implementación previa a esta corrección y se conserva como historial. En esta reanudación solo se modificaron `terminal-view.component.ts`, `terminal-view.component.spec.ts`, las casillas del plan y los dos artefactos de resumen/trazabilidad. Los pasos anteriores no se reimplementaron.

### Regresiones y Red/Green observados

Comando independiente, idéntico antes y después de modificar producción:

```text
npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
```

- Baseline del archivo sin cambios, 15:50 UTC: **50 correctas**.
- Se escribieron primero dos ejemplos Given/When/Then ejecutables en Jasmine con HTTP/EventSource controlados: reapertura durante overview que termina en 503 y varias reaperturas durante overview que devuelve datos anteriores al corte. Se mantuvieron los escenarios BDD de transporte existentes, sin duplicar su implementación.
- Red, 15:51 UTC: **2 fallidas, 50 correctas**. En ambos casos: `Expected one matching request ... /api/overview?edited=1, found none`, al buscar la consulta posterior a finalizar la petición pendiente. No hubo errores de importación ni de runner.
- La primera implementación pasó ambos casos nuevos, pero una prueba existente detectó que se había suprimido también la apertura inicial recibida después de terminar el overview. Se conservó ese refresco compatible: solo se omite la apertura inicial mientras ya hay carga; una reconexión real durante carga siempre invalida.
- Green final del mismo filtro, 15:53 UTC: **54 correctas**, incluidas dos comprobaciones complementarias de aislamiento al cambiar de space y cancelación al destruir. Timeout de 10 segundos por caso; sin sleeps.

### Decisión de implementación

`overviewRecoveryPending` agrupa las reaperturas mientras hay una consulta activa. `finalize` consume esa invalidación una sola vez al terminar la petición vigente, con éxito o error, y lanza la consulta de recuperación. Una respuesta correcta de recuperación elimina el error y termina la carga; si esa recuperación falla sin un nuevo corte, no se reintenta indefinidamente. Focus durante carga sigue sin lanzar peticiones paralelas.

El cambio de space y la destrucción limpian la invalidación. La finalización comprueba destrucción, número de petición y space capturado; éxito/error antiguos tampoco pueden repoblar la vista de otro space. No se modificó el transporte compartido, el payload de eventos ni el backend.

### Verificación final repetida

| Comando | Resultado observado tras Step 9 |
|---|---|
| Filtro Angular de los cuatro archivos del contrato | 80 correctas |
| `npx cucumber-js features/retorno-terminal.feature` | 3 escenarios y 48 pasos correctos |
| Filtro PTY/actividad/aprobaciones del contrato | 19 correctas |
| `npm test` | 679 correctas; antes de Step 9: 675 |
| `npm run test:bdd` | 207 escenarios y 3365 pasos correctos |
| `npm run test:server` | 204 correctas, 0 fallidas/omitidas |
| `npm run lint` | Correcto |
| `npm run format:check` | Mismos tres fallos preexistentes enumerados arriba; archivos sin tocar |
| Prettier `--check` explícito de los ocho TypeScript de aplicación/pruebas modificados de esta etapa | Correcto |
| `npx ng test --watch=false --code-coverage` | 679 correctas; líneas 88.51 % (4364/4930) |
| `npm run verify:coverage` | Correcto: 88.52 % por redondeo del verificador; `coverage/aidlc-viewer-app/lcov.info` |
| `npm run test:server:coverage` | 204 correctas; líneas 91.40 %, umbral 80 % efectivo |
| `npm run build:app` / `npm run build:server` | Ambos correctos, ejecutados por separado |

No se rebajaron umbrales, añadieron exclusiones, instalaron paquetes ni cambiaron runners/configuración. Persisten las advertencias previas de npm, recursos/sanitización en Karma y NG8102 del build.

No se repitió la observación de navegador real del Step 6: el recorrido HTTP/1.1 previo queda documentado arriba, no es una prueba del solapamiento ni de saturación. Los cuatro casos adicionales usan HTTP controlado; no se simularon cortes de red reales ni se ejecutó CI. No quedan pruebas nuevas escritas sin ejecutar. FR1/FR2/FR3 incorporan la recuperación y su evidencia; NFR2 conserva sus comprobaciones verdes; **NFR1 sigue GAP** por formato global preexistente y CI pendiente antes de integrar.
