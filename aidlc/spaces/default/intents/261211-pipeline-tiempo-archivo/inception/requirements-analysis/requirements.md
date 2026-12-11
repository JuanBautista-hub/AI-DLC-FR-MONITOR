# Requisitos — métricas y archivos del pipeline

## Análisis de la intención

La persona quiere que la cronología Angular de un intent AI-DLC haga visible cuánto tiempo ha transcurrido en cada etapa y en el intent completo, y qué archivo se relaciona con la actividad observada. También pidió verificar la fuente actual de tiempos.

La inspección confirmó que AI-DLC ya persiste eventos de auditoría con marcas de tiempo y eventos de inicio/cierre para etapas y workflows. **No persiste duraciones ya calculadas ni una medida fiable del tiempo activo de trabajo.** Por ello, la vista puede calcular tiempo transcurrido a partir de eventos correlacionados. El tiempo activo solo se mostrará si en el futuro existe instrumentación suficiente para medirlo de forma fiable; no se inferirá del tiempo transcurrido.

## Requisitos funcionales

### FR1. Tiempo transcurrido por etapa

El visor calculará y mostrará la duración transcurrida de una etapa a partir de las marcas de inicio y cierre atribuibles a la misma ejecución.

- **FR1.1** Para una etapa abierta que se haya confirmado como iniciada, el contador avanzará localmente cada segundo y se congelará al recibir un cierre válido; no hará solicitudes HTTP por segundo.
- **FR1.2** Cuando no pueda correlacionarse un inicio y un cierre fiables, la duración se presentará como no disponible o parcial, nunca como cero ni como una duración exacta inventada.
- **FR1.3** Las esperas por aprobación, pausas y huecos quedan incluidas en el tiempo transcurrido y se identificarán como tal; no se rotulará ese valor como tiempo activo.
- **FR1.4** Eventos duplicados, empates, intentos reabiertos, saltos, fallos y datos mal formados no se combinarán silenciosamente para fabricar una duración.

### FR2. Tiempo transcurrido total

El visor mostrará el tiempo transcurrido total del intent seleccionado desde un inicio válido hasta el cierre del workflow o, si sigue abierto, hasta el momento actual.

- **FR2.1** El total será el intervalo de pared inicio→fin/ahora; no será la suma de las duraciones de etapa, por lo que no duplicará intervalos solapados.
- **FR2.2** La vista indicará el carácter parcial o no disponible del total cuando falten marcas fiables.
- **FR2.3** La UI actualizará el contador en el cliente cada segundo y actualizará sus datos cuando reciba eventos SSE existentes; no añadirá polling por segundo.

### FR3. Tiempo activo cuando sea medible

El visor solo presentará tiempo activo separado del tiempo transcurrido cuando haya señales de actividad y espera con inicio, cierre y correlación suficientes para sostener la medición.

- **FR3.1** Con los registros actuales, que no delimitan de forma fiable el trabajo activo ni todas las esperas, el tiempo activo se indicará como no disponible; no se aproximará mediante `mtime`, `updatedAt`, el último evento ni el total transcurrido.
- **FR3.2** Si se incorpora instrumentación futura, la UI distinguirá explícitamente «tiempo activo» de «tiempo transcurrido» y marcará mediciones incompletas o estimadas.

### FR4. Archivo asociado a la actividad

El visor mostrará el último archivo registrado por un evento pertinente, con la hora y el contexto de esa misma fila (intent/ejecución, etapa y unidad cuando existan).

- **FR4.1** La etiqueta será «Último archivo registrado» salvo que una señal explícita y correlacionada de inicio/fin de operación permita confirmar que el archivo sigue en curso.
- **FR4.2** Una señal explícita podrá mostrarse como «Archivo en curso» solo mientras su operación correlacionada permanezca abierta y vigente. Si no hay señal, no se afirmará que un archivo esté en uso.
- **FR4.3** La vista no combinará la ruta de un evento con la etapa, unidad o tiempo de una fila diferente; si no hay archivo registrado pertinente, lo indicará claramente.
- **FR4.4** Las rutas se tratarán como datos y se validarán con los límites de lectura existentes antes de ofrecer navegación o apertura.

## Requisitos no funcionales

### NFR1. Actualización sin sondeo por segundo

Los contadores abiertos avanzarán en la UI con reloj local a intervalos de un segundo, sin generar solicitudes HTTP adicionales por ese intervalo. La reconciliación de datos utilizará las notificaciones SSE existentes.

### NFR2. Integridad de las medidas

Todo valor presentado como duración tendrá marcas de tiempo válidas y correlación determinista dentro del mismo intent y ejecución; la UI distinguirá valores exactos, parciales y no disponibles.

### NFR3. Seguridad de rutas

La presentación de archivos no ampliará el acceso al sistema de archivos ni el alcance de lectura del visor; toda apertura seguirá la validación de ruta y la frontera del workspace ya aplicadas.

## Restricciones

- Aplicación local Angular con servidor Node/CommonJS existente; no añadir frameworks ni infraestructura de despliegue.
- Mantener SSE y las rutas HTTP actuales salvo que el diseño posterior demuestre que hace falta un contrato aditivo.
- El feed del cliente se recorta; el cálculo de duraciones no debe depender solo del historial recortado si eso descarta los eventos de inicio requeridos.
- El registro de auditoría contiene marcas de tiempo, no una métrica precomputada de tiempo activo. Las marcas de inicio/cierre no están garantizadas en todos los registros históricos.

## Supuestos

- El usuario quiere observar el intent seleccionado en la vista Angular `/app/pipeline`, no la interfaz legada.
- Se acepta «Último archivo registrado» como la representación honesta mientras el sistema no emita señales fiables de operación en curso.
- Los tiempos de auditoría son UTC; la capa de presentación podrá formatearlos según la convención de la UI.

## Fuera de alcance

- Crear telemetría nueva para medir ejecución activa, trabajo concurrente o lectura/escritura en curso.
- Modificar el formato o la semántica del ledger AI-DLC.
- Prometer tiempos exactos para auditorías antiguas sin marcas correlacionables.
- Cambiar la UI legada, el editor de documentos, el servidor de despliegue o el pipeline de CI.

## Escenarios de aceptación

1. **Etapa en curso** — Dado un evento de inicio válido de la ejecución actual y ningún cierre, cuando se abre el pipeline, se muestra el tiempo transcurrido y avanza localmente cada segundo sin emitir una petición HTTP por segundo.
2. **Etapa completada** — Dado inicio y cierre válidos y correlacionados, cuando se muestra la etapa, se presenta el intervalo entre ambos y el valor permanece estable tras el cierre.
3. **Inicio faltante o ambiguo** — Dada una auditoría sin pareja inequívoca, cuando se representa la etapa, su duración aparece como parcial o no disponible, nunca como cero o exacta.
4. **Total** — Dado un workflow iniciado, cuando sigue abierto, el total corre desde el inicio hasta ahora; cuando existe cierre válido, se congela en inicio→cierre. No se calcula sumando etapas.
5. **Archivo reciente** — Dada una fila pertinente con `File`, cuando no hay señal explícita de operación abierta, se muestra «Último archivo registrado» con su hora y el contexto de esa misma fila, no «Archivo en curso».
6. **Archivo en curso verificable** — Dada una señal explícita y correlacionada de inicio sin cierre de operación, se muestra «Archivo en curso»; al llegar el cierre o caducar la señal, deja de mostrarse como actual.
7. **Sin actividad de archivo** — Dado que ninguna fila pertinente contiene archivo, se indica que no hay archivo registrado, sin inferir uno a partir de `mtime`, terminal ni selección del usuario.
8. **Actualización por eventos** — Dado un evento SSE nuevo, cuando invalida los datos del pipeline, se actualizan datos y anclas del reloj; el contador visual no depende de sondeo periódico.

## Open questions

None.
