# Reglas de negocio — Functional Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR3, FR6, NFR1–NFR4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1, US1.2, US2.1, US6.1, US6.2; AC3.1.1, AC3.1.3, AC3.2.1, AC3.2.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` y `unit-of-work-story-map.md` (U1 `u1-terminal-skeleton`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md` (copy exacto y estados)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-design-questions.md` (Q1–Q5 = A)

## Reglas de negocio (fuente de verdad)

```yaml
rules:
  - id: BR1.1
    statement: "Solo se aceptan como comando los valores exactos '', 'opencode', 'claude' y 'kiro-cli'; la coincidencia es sensible a mayúsculas y no recorta espacios."
    category: validation
    applies_to: "POST /api/agent/start; TerminalLauncherPolicy; TerminalSession"
    trigger: "Llega una petición de inicio con un valor de command"
    logic: "IF command es cadena y pertenece a {'', 'opencode', 'claude', 'kiro-cli'} THEN aceptar; ELSE rechazar con 400 (incluye ' opencode ', '   ', 'OpenCode', 'claude; algo' y valores no cadena)."
    violation: "400 Bad Request RFC 9457; no se abre ni modifica la sesión PTY."
    source: "FR1.1, FR1.2, NFR2; AC1.1.1, AC1.1.2, AC1.1.4; Q1 = A"

  - id: BR1.2
    statement: "Un lanzador no permitido devuelve 400 application/problem+json con type, title, status, detail e instance; TerminalSession revalida la allowlist antes de inyectar el comando en el PTY."
    category: authorization
    applies_to: "TerminalHttpApi.start; TerminalSession.start"
    trigger: "Se envía POST /api/agent/start con un command no permitido"
    logic: "IF la política rechaza el command THEN responder 400 RFC 9457 en español y no abrir ni modificar el PTY; la revalidación en TerminalSession aplica la misma política."
    violation: "Rechazo 400; la sesión previa permanece intacta."
    source: "FR1.2, FR1.3; AC1.1.3, AC1.1.4"

  - id: BR1.3
    statement: "Un command vacío ('' o ausente) abre solo el shell: el PTY se abre sin inyectar ningún comando."
    category: policy
    applies_to: "POST /api/agent/start; TerminalSession.start"
    trigger: "command es '' o no viene en el cuerpo"
    logic: "IF command es '' o ausente THEN abrir PTY en cwd y no escribir ningún comando en el shell."
    violation: "No se escribe nada en el shell; la sesión queda en el prompt del shell."
    source: "FR1.1; AC1.1.2"

  - id: BR1.4
    statement: "Un lanzador permitido inicia la sesión: POST /api/agent/start responde 200 {ok:true, info}; si ya hay sesión activa se detiene la anterior y se abre la nueva."
    category: policy
    applies_to: "POST /api/agent/start; TerminalSession"
    trigger: "Llega un command permitido"
    logic: "IF allowlist acepta y PTY disponible THEN detener la sesión previa si existe, abrir PTY con cwd/cols/rows, inyectar el comando permitido tras 400 ms y devolver 200 {ok:true, info}."
    violation: "Si el PTY no está disponible aplica BR2.4 (501)."
    source: "FR1.1, FR2.2; AC1.1.1, AC2.1.2"

  - id: BR1.5
    statement: "El servidor incluye pruebas unitarias/de servidor para cada lanzador permitido y para lanzadores rechazados como parte de la definición de terminado."
    category: policy
    applies_to: "Pruebas de servidor (node:test) de TerminalLauncherPolicy y de la ruta POST /api/agent/start"
    trigger: "Se ejecuta la suite de pruebas del servidor"
    logic: "IF se ejecuta la suite THEN existen casos para '', opencode, claude y kiro-cli y para rechazos representativos (mayúsculas, caracteres adicionales, espacios, no cadena)."
    violation: "La suite no cubre la allowlist completa."
    source: "FR1.4, NFR1; AC1.1.5"

  - id: BR1.6
    statement: "Las lecturas de /api/agent exigen sameOrigin; las escrituras (/api/agent/start|input|resize|stop) exigen trustedLocal o sameOrigin + x-viewer-token; una petición no autorizada se rechaza sin tocar el PTY."
    category: authorization
    applies_to: "TerminalHttpApi (rutas GET/POST /api/agent*)"
    trigger: "Llega cualquier petición a /api/agent*"
    logic: "IF lectura y sameOrigin THEN permitir; IF escritura y (trustedLocal o sameOrigin con x-viewer-token igual al token del proceso) THEN permitir; ELSE responder 403 RFC 9457 sin abrir ni modificar la sesión."
    violation: "403 con problem+json; la sesión PTY no cambia."
    source: "NFR2; AC1.1.6; C1"

  - id: BR1.7
    statement: "Los errores y registros no exponen secretos, tokens, cuerpos crudos ni detalles internos; los 5xx usan un detalle genérico."
    category: policy
    applies_to: "TerminalHttpApi, TerminalSession, TerminalApiClient, TerminalFeedback"
    trigger: "Se construye una respuesta de error o un mensaje visible"
    logic: "IF se responde 5xx THEN usar detail genérico (sendFailure) y registrar la causa internamente; IF se muestra un error en UI THEN usar solo detail/title seguro o el copy genérico, nunca JSON crudo, stack traces ni tokens."
    violation: "Ningún secreto ni detalle interno aparece en logs, URLs, mensajes o respuestas."
    source: "NFR2; AC1.1.7"

  - id: BR2.1
    statement: "Las rutas POST /api/agent* validan el cuerpo y sus parámetros: límites 64 KB (start), 256 KB (input) y 4 KB (resize); JSON inválido o excesivo devuelve 400; cols se acota a 2-500 y rows a 1-300; cwd por defecto es projectRoot."
    category: validation
    applies_to: "POST /api/agent/start|input|resize"
    trigger: "Llega el cuerpo de una ruta POST /api/agent*"
    logic: "IF el cuerpo supera el límite o no es JSON THEN 400 RFC 9457; ELSE aplicar valores por defecto y acotar cols/rows; cwd = projectRoot si no viene."
    violation: "400 con problem+json; no se modifica la sesión."
    source: "C1; implementación existente de terminal-routes.ts/agent.ts (regla técnica sin AC propio)"

  - id: BR2.2
    statement: "GET /api/agent devuelve el estado extendido AgentState en un solo ciclo: info, buffer, files, metrics, context, gates y gateState; el SSE solo transporta eventos agent (data/state/files/edited) y change, nunca el estado extendido."
    category: calculation
    applies_to: "TerminalHttpApi (GET /api/agent), TerminalSession, TerminalContextProvider, SystemMetricsProvider"
    trigger: "La UI consulta GET /api/agent (carga inicial o re-consulta tras SSE agent/change)"
    logic: "IF se atiende GET /api/agent THEN componer info + buffer + files + metrics + context + gates + gateState; no crear endpoints ni polling separados para métricas/contexto; los eventos agent/data|state|files|edited y change solo son señales de refresco."
    violation: "Estado incompleto o incoherente entre campos."
    source: "FR3.1, FR3.3; AC3.1.1, AC3.2.1; C1, C2"

  - id: BR2.3
    statement: "Existe una sola sesión PTY por proceso: iniciar con una sesión activa detiene la anterior, la sesión sobrevive al desmontaje de la UI y solo se detiene con una petición explícita."
    category: policy
    applies_to: "TerminalSession"
    trigger: "start/stop o navegación fuera de la vista de terminal"
    logic: "IF start con sesión activa THEN stop previa y abrir nueva; IF la UI se desmonta THEN no detener el PTY; IF stop explícito THEN cerrar PTY y marcar running=false."
    violation: "Sesión duplicada o sesión detenida sin petición."
    source: "FR2.2; AC1.1.1; C1; components.md (TerminalSession)"

  - id: BR2.4
    statement: "Si node-pty no está disponible, la sesión informa available=false con ptyError, el inicio responde 501 RFC 9457 y la ventana sigue operativa para reintentar."
    category: policy
    applies_to: "TerminalSession, TerminalHttpApi, TerminalXtermArea, TerminalWindow"
    trigger: "Se consulta estado o se intenta iniciar sin pty disponible"
    logic: "IF pty.available es false THEN info.available=false con ptyError; POST /api/agent/start responde 501 problem+json; la UI muestra el mensaje de PTY no disponible con Reintentar y no muestra una sesión falsa."
    violation: "Ninguna sesión ficticia; la ventana permanece abierta."
    source: "FR2.2, NFR4; AC2.1.4; C1"

  - id: BR2.5
    statement: "El buffer de salida conserva como máximo los últimos 400 KB; la salida se agrupa con throttle de 25 ms antes de publicarse como evento agent/data y de añadirse al buffer; los archivos detectados se limitan a los 10 más recientes que sean abribles y del proyecto."
    category: calculation
    applies_to: "TerminalSession (append/flush/scanForFiles)"
    trigger: "Llega salida del PTY o cambia la lista de archivos detectados"
    logic: "IF llega salida THEN añadir al buffer truncando por la cola a 400 KB y acumular en pending; IF vence el throttle de 25 ms THEN publicar agent/data y escanear archivos; IF cambia la lista de archivos THEN publicar agent/files."
    violation: "Buffer acotado y eventos agrupados; nunca se publica estado extendido por SSE."
    source: "FR2.2, FR3.1; AC2.1.2; C1, C2; implementación existente de agent.ts"

  - id: BR2.6
    statement: "POST /api/agent/input sin sesión activa devuelve 409 RFC 9457; con sesión activa devuelve 200 {ok:true} y escribe los datos en el PTY."
    category: constraint
    applies_to: "POST /api/agent/input; TerminalSession.write"
    trigger: "Llega una entrada de teclado a la sesión"
    logic: "IF no hay sesión activa o está deteniéndose THEN 409 problem+json; ELSE escribir data en el PTY y responder 200 {ok:true}."
    violation: "409 con problem+json sin tocar el PTY."
    source: "C1; implementación existente de agent.ts (regla técnica sin AC propio)"

  - id: BR2.7
    statement: "POST /api/agent/stop detiene la sesión PTY y responde 200 {ok:true, info} (running=false); si no hay sesión devuelve 200 con info running=false; si el cierre falla responde 500 RFC 9457 con 'No se pudo cerrar la sesión de terminal.'."
    category: policy
    applies_to: "POST /api/agent/stop; TerminalSession.stop"
    trigger: "Llega una petición de detención"
    logic: "IF hay sesión y el cierre tiene éxito THEN 200 {ok:true, info}; IF no hay sesión THEN 200 con info; IF el cierre falla THEN 500 problem+json con el mensaje en español."
    violation: "500 con problem+json; la sesión sigue activa."
    source: "C1; implementación existente de agent.ts/terminal-routes.ts (regla técnica sin AC propio)"

  - id: BR2.8
    statement: "Al salir el proceso PTY se añade la línea '[proceso finalizado (código N)]', se vacía el buffer pendiente, running pasa a false, se guarda exitCode y se publica agent/state; la UI deja de mostrar sesión activa."
    category: policy
    applies_to: "TerminalSession (onExit); TerminalWindow"
    trigger: "El proceso del PTY termina por sí mismo"
    logic: "IF onExit THEN anexar el aviso de fin de proceso, flush, marcar running=false y exitCode, emitir state; la UI deriva sessionActive=false y estado vacío."
    violation: "La UI no debe seguir mostrando una sesión activa."
    source: "comportamiento existente de agent.ts (regla técnica sin AC propio); NFR4"

  - id: BR2.9
    statement: "GET /api/agent/files exige sameOrigin y responde 200 {files} con la misma lista de archivos detectados que AgentState.files; sin sesión devuelve {files: []} y un origen no permitido recibe 403 RFC 9457."
    category: calculation
    applies_to: "TerminalHttpApi (GET /api/agent/files); TerminalSession.getFiles"
    trigger: "La UI consulta GET /api/agent/files"
    logic: "IF sameOrigin THEN responder 200 {files: lastFiles} (lista vacía si no hay sesión ni archivos); ELSE 403 problem+json."
    violation: "Respuesta coherente con AgentState.files; 403 en origen no permitido."
    source: "C1; terminal-routes.ts (regla técnica del contrato sin AC propio)"

  - id: BR3.1
    statement: "El contexto AI-DLC se deriva del intent activo (aidlc/active-space y el cursor active-intent) leyendo aidlc-state.md: intent, fase, etapa y estado de ## Current Status."
    category: calculation
    applies_to: "TerminalContextProvider"
    trigger: "Se compone GET /api/agent"
    logic: "IF existe space activo y cursor active-intent con aidlc-state.md legible THEN contextState=ok con intent, phase, stage, status; ELSE aplicar BR3.5."
    violation: "Contexto coherente con el estado del intent activo."
    source: "FR3.3; AC3.2.1; C1"

  - id: BR3.2
    statement: "Un Gate pendiente es una etapa en estado [?] de ## Stage Progress del aidlc-state.md del intent activo; [R] y cualquier otro estado no cuentan como Gate; el orden es el de aparición en la sección."
    category: calculation
    applies_to: "TerminalContextProvider"
    trigger: "Se compone GET /api/agent con aidlc-state.md legible"
    logic: "IF la línea de etapa tiene [?] THEN crear GatePending con id = slug de la etapa y stage = slug de la etapa (mismo valor); IF [?] no aparece THEN lista vacía; las etapas [R], [-], [ ], [x], [S] se ignoran."
    violation: "Lista de Gates vacía o incompleta según las marcas reales."
    source: "FR4.1, FR4.2; AC3.2.1; Q3 = A"

  - id: BR3.3
    statement: "El artefacto de un Gate es el archivo .md más reciente (por mtime, desempate determinista por ruta) de la carpeta de la etapa del intent activo, confinado al proyecto: en fases no-Construction es <record>/<phase>/<stage>/; en Construction se busca en <record>/construction/<unit>/<stage>/ de todas las unidades y gana el .md más reciente entre todas. Si no hay carpeta o no contiene .md, artifactPath=null y artifactExists=false."
    category: calculation
    applies_to: "TerminalContextProvider"
    trigger: "Se resuelve cada GatePending"
    logic: "IF la etapa pertenece a Construction THEN buscar en <record>/construction/*/<stage>/; ELSE buscar en <record>/<phase>/<stage>/; IF hay uno o más .md dentro del proyecto THEN elegir el de mtime más reciente (desempate por ruta) y marcar artifactExists=true; ELSE artifactPath=null y artifactExists=false."
    violation: "El botón Revisar artefacto queda deshabilitado con su tooltip si no hay artefacto."
    source: "FR3.5; AC3.3.1, AC3.3.2, AC3.3.3; Q4 = A"

  - id: BR3.4
    statement: "gateState es ok si aidlc-state.md es legible con intent activo y ## Stage Progress interpretable (aunque haya 0 Gates), manual si es legible pero no hay intent activo o no se puede interpretar ## Stage Progress ('Gate no detectado'), y unreadable si falla la lectura ('Gate: error')."
    category: calculation
    applies_to: "TerminalContextProvider"
    trigger: "Se compone GET /api/agent"
    logic: "IF lectura falla THEN unreadable; ELSE IF no hay intent activo o falta/está mal formado ## Stage Progress THEN manual; ELSE ok."
    violation: "La UI distingue correctamente sin gates, modo manual y error de lectura."
    source: "FR4.2, FR4.3; AC3.2.5; Q5 = A"

  - id: BR3.5
    statement: "contextState es ok con intent activo legible, no-intent si no hay intent activo ('Sin intent activo') y unreadable si falla la lectura ('Contexto no disponible'); intent es null solo en no-intent y cadena vacía en unreadable."
    category: calculation
    applies_to: "TerminalContextProvider"
    trigger: "Se compone GET /api/agent"
    logic: "IF lectura falla THEN contextState=unreadable e intent=''; ELSE IF no hay intent activo THEN contextState=no-intent e intent=null; ELSE contextState=ok."
    violation: "La ventana muestra el texto de reserva correspondiente sin romperse."
    source: "FR3.3, NFR4; AC3.2.5; C1"

  - id: BR3.6
    statement: "TerminalContextProvider es la única capa de confinamiento de artefactos de Gate: solo lee el árbol del intent activo y nunca modifica archivos del intent ni resuelve rutas fuera de la raíz del proyecto."
    category: constraint
    applies_to: "TerminalContextProvider"
    trigger: "Se deriva el artefacto de cada GatePending"
    logic: "IF una ruta candidata sale de la raíz del proyecto, es un symlink fuera de ella o no existe THEN descartarla (artifactPath=null); nunca escribir en el árbol del intent."
    violation: "Ruta no confinada rechazada; sin mutaciones en disco."
    source: "NFR2; C1; components.md (TerminalContextProvider)"

  - id: BR4.1
    statement: "SystemMetricsProvider calcula RAM como (1 - freemem/totalmem) * 100 redondeado a entero 0-100 y CPU como el delta de tiempos acumulados de os.cpus() entre dos llamadas consecutivas; la primera lectura fija la línea base y devuelve cpuPct=null."
    category: calculation
    applies_to: "SystemMetricsProvider"
    trigger: "Se compone GET /api/agent"
    logic: "IF es la primera muestra de CPU THEN guardar los tiempos acumulados y devolver cpuPct=null; ELSE calcular el porcentaje no inactivo del delta y redondearlo a entero 0-100; ramPct se calcula siempre que la lectura funcione."
    violation: "cpuPct=null se muestra como 'n/d' sin bloquear ni fallar el estado."
    source: "FR3.1; AC3.1.1; Q2 = A"

  - id: BR4.2
    statement: "La muestra es {cpuPct, ramPct, collectedAt, available}: una métrica null indica 'n/d' (parcial) y se distingue de 0; si la lectura falla del todo, available=false con ambas métricas null, sin lanzar error ni bloquear GET /api/agent."
    category: calculation
    applies_to: "SystemMetricsProvider; TerminalHttpApi (campo metrics)"
    trigger: "Se toma la muestra del ciclo de estado"
    logic: "IF la lectura del módulo os funciona parcialmente THEN available=true con el campo faltante null; IF falla del todo THEN available=false; nunca propagar una excepción al estado."
    violation: "La ventana degrada con 'CPU n/d' o 'CPU/RAM: No disponible' sin romperse."
    source: "FR3.2, NFR4; AC3.1.1, AC3.1.3; C1"

  - id: BR4.3
    statement: "Las métricas se toman dentro del mismo ciclo de estado de GET /api/agent, sin endpoint separado, sin polling y sin eventos SSE propios."
    category: constraint
    applies_to: "SystemMetricsProvider; TerminalHttpApi; TerminalApiClient"
    trigger: "La UI consulta GET /api/agent"
    logic: "IF se compone AgentState THEN invocar SystemMetricsProvider en ese ciclo; no exponer /api/metrics ni temporizadores de polling."
    violation: "Una sola petición de estado por refresco; sin peticiones extra de métricas."
    source: "FR3.1, NFR5; AC3.1.1; C1, C2"

  - id: BR5.1
    statement: "El menú Iniciar muestra solo los lanzadores permitidos (opencode, claude, kiro-cli, Otro (solo terminal)), con el último lanzador marcado con icono de check y '(Último)' (no solo color), y el historial accionable de hasta 20 comandos debajo."
    category: policy
    applies_to: "LauncherMenu; TerminalWindow"
    trigger: "El operador activa [> Iniciar]"
    logic: "IF el menú se abre THEN renderizar role=menu con los cuatro lanzadores permitidos, marcar el que coincide con lastLauncher y listar el historial más reciente primero."
    violation: "Nunca se listan lanzadores no permitidos."
    source: "FR2.1, FR6.2; AC2.1.1, AC6.1.1; interaction-spec.md (LauncherMenu)"

  - id: BR5.2
    statement: "Con sesión activa, [> Iniciar] sigue habilitado para consultar el historial, pero los lanzadores quedan deshabilitados con aria-disabled='true' (sin disabled nativo), tooltip 'Hay una sesión activa. Detenla para iniciar otro lanzador.' e ignoran clic/Enter/Espacio."
    category: constraint
    applies_to: "LauncherMenu; TerminalWindow; AgentTerminalHeader base"
    trigger: "El operador abre el menú Iniciar con sessionActive=true"
    logic: "IF sessionActive es true THEN los lanzadores son aria-disabled y no inician sesión; el historial sigue accionable; [> Iniciar] permanece habilitado."
    violation: "No se abre una segunda sesión desde el menú."
    source: "FR2.1; interaction-spec.md (LauncherMenu y tabla de copy)"

  - id: BR5.3
    statement: "Elegir un lanzador permitido sin sesión activa llama a POST /api/agent/start con {command}; con 200 la sesión pasa a activa, xterm muestra la sesión, se guarda el último lanzador en localStorage y el menú se cierra enfocando xterm; mientras se inicia se muestra estado ocupado y nunca una sesión falsa."
    category: policy
    applies_to: "TerminalWindow, LauncherMenu, TerminalApiClient, TerminalPreferencesStore, TerminalXtermArea"
    trigger: "El operador elige un lanzador habilitado en el menú Iniciar"
    logic: "IF hay respuesta 200 THEN actualizar info/sesión, guardar lastLauncher, cerrar menú y enfocar xterm; IF hay error THEN aplicar BR5.4/BR6."
    violation: "Sin sesión falsa; sin guardar lanzador en caso de rechazo."
    source: "FR2.2, FR2.3, FR6.1; AC1.2.1, AC2.1.2, AC6.1.1"

  - id: BR5.4
    statement: "Si el inicio falla no se muestra una sesión falsa y no se rompe una sesión existente; el botón de la alerta depende del tipo: 'Elegir lanzador' en rechazo de allowlist (abre el menú y enfoca el primer lanzador permitido) y 'Reintentar' en conexión/PTY (reintenta con el último lanzador permitido válido)."
    category: policy
    applies_to: "TerminalWindow, TerminalFeedback, LauncherMenu, TerminalApiClient"
    trigger: "POST /api/agent/start devuelve error o falla la conexión"
    logic: "IF error de allowlist THEN alerta con 'Elegir lanzador' y no reenviar la petición rechazada; IF conexión o PTY THEN alerta con 'Reintentar' que reintenta el inicio con lastLauncher; mantener operativa cualquier sesión previa."
    violation: "El foco sigue la regla por tipo de error; la ventana sigue operativa."
    source: "FR1.3, FR2.2, NFR4; AC1.2.2, AC2.1.4; interaction-spec.md (Retry action)"

  - id: BR5.5
    statement: "El menú Iniciar es accesible por teclado y ARIA: role=menu/menuitem, flechas para navegar, Enter/Espacio activan un ítem habilitado, Escape cierra y devuelve el foco a [> Iniciar], y el foco entra en el primer ítem al abrir."
    category: constraint
    applies_to: "LauncherMenu; AgentTerminalHeader base"
    trigger: "Apertura o interacción de teclado en el menú Iniciar"
    logic: "IF se abre el menú THEN enfocar el primer ítem; IF Escape THEN cerrar y enfocar [> Iniciar]; IF Enter/Espacio en lanzador deshabilitado THEN no activar."
    violation: "Teclado y lector de pantalla operan el menú completo."
    source: "NFR3; interaction-spec.md (LauncherMenu); components.md"

  - id: BR5.6
    statement: "El historial se muestra más reciente primero (máximo 20) y es accionable: activar una entrada inserta el comando en la línea de entrada de xterm sin enviarlo, cierra el menú y enfoca xterm; sin historial muestra 'Sin comandos recientes' y durante la carga 'Cargando historial de comandos...' (role=status)."
    category: policy
    applies_to: "LauncherMenu; TerminalWindow; TerminalXtermArea"
    trigger: "El menú Iniciar muestra el historial o el operador activa una entrada"
    logic: "IF hay entradas THEN listarlas con aria-label 'Insertar comando en la terminal: {comando}'; IF se activa una THEN insertar el texto en xterm sin Enter, cerrar menú y enfocar xterm; IF está vacío o corrupto THEN mostrar 'Sin comandos recientes'."
    violation: "La sesión no recibe Enter al insertar desde el historial."
    source: "FR6.2, FR6.4; AC2.1.1, AC6.1.2, AC6.2.1, AC6.2.3; interaction-spec.md (LauncherMenu)"

  - id: BR5.7
    statement: "Solo se registran en el historial los comandos efectivamente enviados en la sesión (líneas no vacías enviadas con Enter desde xterm y comandos de respuesta/atajo cuando existan), más reciente primero, con tope de 20 que descarta el más antiguo; nunca se persiste salida de terminal, archivos ni secretos."
    category: policy
    applies_to: "TerminalPreferencesStore; TerminalWindow; TerminalXtermArea (commandSubmitted)"
    trigger: "Se envía una línea no vacía con Enter en xterm (commandSubmitted)"
    logic: "IF linea.trim() no está vacía y fue enviada THEN insertar al inicio del historial, recortar a 20 y guardar; IF es una inserción sin enviar o línea vacía THEN no registrar; nunca guardar buffer, archivos ni tokens."
    violation: "localStorage solo contiene comandos y último lanzador; tope de 20 aplicado."
    source: "FR6.2, FR6.3, NFR2; AC6.1.3, AC6.2.1, AC6.2.2, AC6.2.4"

  - id: BR5.8
    statement: "TerminalPreferencesStore guarda último lanzador e historial bajo la clave 'aidlc-viewer:terminal:<space>:<projectKey>', donde <space> es el campo `space` de /api/overview ('default' si falta) y <projectKey> es el campo `project` (raíz del proyecto) saneado a [A-Za-z0-9._-] (el resto como guiones, colapsados y sin guiones en los extremos; 'default' si queda vacío o falta); degrada ante localStorage no disponible, JSON corrupto o cuota agotada: estado vacío, sin bloquear el inicio ni borrar un último lanzador válido."
    category: policy
    applies_to: "TerminalPreferencesStore"
    trigger: "Lectura o escritura de preferencias al abrir el menú o iniciar sesión"
    logic: "IF localStorage falla o el contenido es inválido THEN devolver estado vacío y continuar; IF la cuota se agota al escribir historial THEN no borrar el último lanzador válido; calcular <space> y <projectKey> con la regla de la sentencia al construir la clave."
    violation: "El menú sigue operativo; el inicio no se bloquea."
    source: "FR6.1, FR6.4, NFR4; AC6.1.1, AC6.1.2, AC6.2.3; C3"

  - id: BR6.1
    statement: "TerminalApiClient normaliza los errores a los tipos base de U1 del contrato C4 (allowlist, connection, session-start, unknown): usa detail/title seguro del problem+json cuando existe, normaliza {error} legado, y si falta detail o no es JSON usa el copy genérico; nunca muestra JSON crudo, stack traces, tokens ni secretos. Las ramas state-load y metrics-load son extensión de U2 (C4) sobre el mismo retry de TerminalFeedback, no tipos base de U1."
    category: calculation
    applies_to: "TerminalApiClient"
    trigger: "Una petición a /api/agent* responde error o falla la red"
    logic: "IF la respuesta es application/problem+json con detail seguro THEN usar detail; IF es 400 de POST /api/agent/start por allowlist THEN allowlist; IF es error de red/timeout/sin respuesta THEN connection; IF es 501 (PTY no disponible), 5xx u otro fallo de POST /api/agent/start THEN session-start; ELSE unknown con el copy genérico."
    violation: "Mensajes claros en español; sin cuerpos crudos ni secretos."
    source: "FR1.3, NFR2, NFR4; AC1.2.2, AC1.2.3; C1, C4"

  - id: BR6.2
    statement: "Cada tipo de error base de U1 define su acción y foco según C4: allowlist -> 'Elegir lanzador' (abre el menú y enfoca el primer lanzador permitido, sin reenviar la petición rechazada); connection o session-start -> 'Reintentar' (reintenta el inicio con el último lanzador válido y enfoca [> Iniciar] o xterm si abre); unknown -> mensaje genérico sin acción de reintento automático. Las ramas state-load y metrics-load (con su 'Reintentar' que repite GET /api/agent) pertenecen a la extensión de U2 sobre el mismo output retry de TerminalFeedback (C4)."
    category: policy
    applies_to: "TerminalFeedback, TerminalWindow, TerminalApiClient"
    trigger: "El operador activa la acción de una alerta o pulsa Reintentar en el estado de error de xterm"
    logic: "IF tipo allowlist THEN no reenviar la petición rechazada y abrir LauncherMenu enfocando el primer lanzador permitido; IF connection o session-start THEN start con lastLauncher válido; IF unknown THEN mostrar el mensaje genérico; mover el foco según la regla de cada tipo; exponer el output retry de TerminalFeedback para que U2 conecte state-load/metrics-load."
    violation: "Foco y acción coherentes con el tipo; nunca un bucle automático de reintentos."
    source: "FR1.3, FR2.2, NFR3, NFR4; AC1.2.3, AC2.1.4; interaction-spec.md (InlineAlert); C4"

  - id: BR6.3
    statement: "Los errores se muestran inline en la ventana con role=alert, icono, texto exacto en español y botón de acción; las confirmaciones breves van en aria-live=polite; un error nunca rompe ni cierra una sesión activa existente."
    category: policy
    applies_to: "TerminalFeedback, TerminalWindow, TerminalXtermArea"
    trigger: "Se produce o se limpia un error o una confirmación"
    logic: "IF hay error THEN mostrar la franja inline con role=alert y el texto exacto de interaction-spec.md; IF se resuelve THEN retirar la alerta; un error de inicio con sesión previa activa no la modifica."
    violation: "Copy exacto; estado de la sesión preservado."
    source: "FR1.3, NFR3, NFR4; AC1.2.2, AC2.1.4; interaction-spec.md (tabla de copy)"

  - id: BR6.4
    statement: "Mientras la primera consulta GET /api/agent o un inicio en curso está en trámite se muestra el estado de carga/ocupado ('Conectando...' y 'Cargando estado de la terminal...' con role=status) y los controles dependientes quedan deshabilitados; tras 5 s sin respuesta se muestra 'La conexión está tardando más de lo esperado.' con la acción manual Reintentar, sin bucles automáticos. La acción de reintento de la rama de carga de estado/métricas es la extensión state-load/metrics-load de U2 sobre el evento retry de TerminalFeedback (C4)."
    category: policy
    applies_to: "TerminalWindow, TerminalXtermArea, TerminalApiClient, TerminalFeedback"
    trigger: "Carga inicial del estado, inicio en curso o espera superior a 5 s"
    logic: "IF carga o inicio en curso THEN sessionState=loading (estado ocupado) y textos de carga; IF pasan 5 s THEN mostrar el aviso con la acción manual Reintentar; IF llega respuesta THEN actualizar estado y retirar la carga."
    violation: "Controles dependientes deshabilitados hasta conocer el estado real."
    source: "FR2.4, NFR4; AC2.1.5; interaction-spec.md (estado de carga y error tras 5 s); C4"

  - id: BR6.5
    statement: "TerminalApiClient consume los eventos SSE agent (data, state, files y edited) y change por la conexión compartida (SharedEventStream de ViewerDataService) sin abrir EventSource duplicados: agent/data añade salida a xterm, agent/state actualiza la sesión, agent/files actualiza archivos, agent/edited se trata como señal de refresco sin aplicar la lista de archivos editados, y cada señal re-consulta GET /api/agent de forma deduplicada; un refresco fallido muestra alerta de carga con Reintentar manual (rama state-load de U2, C4)."
    category: policy
    applies_to: "TerminalApiClient, TerminalWindow, TerminalXtermArea"
    trigger: "Llega un evento SSE agent o change con la ventana abierta"
    logic: "IF evento agent/data THEN escribir data en xterm y añadir al buffer visible; IF agent/state THEN aplicar info; IF agent/files THEN actualizar files; IF agent/edited, agent o change THEN re-consultar GET /api/agent agrupando/deduplicando re-consultas; IF la re-consulta falla THEN alerta de carga con Reintentar."
    violation: "Una sola conexión SSE compartida; sin polling ni reintentos automáticos."
    source: "FR3.1, NFR5; AC3.1.1; C2"

  - id: BR7.1
    statement: "La ventana base es role=dialog con aria-modal=false y aria-labelledby al h2 'Terminal del agente', con landmarks header y main (aria-label 'Salida de la terminal'), foco inicial en [> Iniciar], foco visible y contraste WCAG 2.1 AA."
    category: constraint
    applies_to: "TerminalWindow, AgentTerminalHeader base, TerminalXtermArea"
    trigger: "La ventana se monta o recibe foco"
    logic: "IF la ventana está visible THEN aplicar roles/landmarks y colocar el foco en [> Iniciar]; mantener contraste y foco visible en todos los controles base."
    violation: "Estructura y foco conformes a interaction-spec.md (TerminalWindow)."
    source: "NFR3; interaction-spec.md (TerminalWindow); components.md"

  - id: BR7.2
    statement: "sessionActive se deriva de la sesión real (info.running && info.available) y es independiente de sessionState: los estados error y las degradaciones parciales no lo sobrescriben ('partial' no es un valor de sessionState); los controles dependientes de sesión se habilitan o deshabilitan a partir de él."
    category: calculation
    applies_to: "TerminalWindow; TerminalUiState"
    trigger: "Cambia info de la sesión o el estado de la ventana"
    logic: "IF info.running es true y available es true THEN sessionActive=true; ELSE false; IF sessionState pasa a error o hay degradaciones parciales (gateState manual/unreadable, metrics null, localStorage degradado) THEN conservar sessionActive según la sesión real; 'partial' no es un valor de sessionState."
    violation: "Los controles dependientes de sesión reflejan la sesión real."
    source: "FR2.4; AC2.1.3; C3; interaction-spec.md (sessionActive)"

  - id: BR7.3
    statement: "TerminalXtermArea (xterm + FitAddon) distingue cuatro estados: idle con el mensaje de dos líneas 'No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.' / 'La sesión se abrirá en esta terminal.'; loading con 'Cargando estado de la terminal...' (role=status); active con la salida del PTY; error con sesión no disponible y botón Reintentar que emite retry."
    category: policy
    applies_to: "TerminalXtermArea; TerminalWindow"
    trigger: "Cambia el estado de la sesión o la ventana se monta"
    logic: "IF state=idle THEN mostrar el mensaje de dos líneas; IF loading THEN texto de carga accesible; IF active THEN renderizar xterm y escribir buffer/SSE; IF error THEN mensaje y Reintentar; el PTY no se detiene al desmontar ni se persiste la salida."
    violation: "Cada estado se ve distinto y accesible; sin sesión falsa."
    source: "FR2.2, NFR3, NFR4; AC2.1.2, AC2.1.4, AC2.1.5; interaction-spec.md (TerminalXtermArea)"

  - id: BR7.4
    statement: "Mientras sessionActive=false, los controles dependientes de sesión de la ventana (incluidos los botones de respuesta y [Revisar artefacto] que las extensiones U2/U3 construyen sobre el mismo contrato) se muestran deshabilitados con aria-disabled='true' sin disabled nativo, son enfocables y explican el motivo por tooltip."
    category: constraint
    applies_to: "TerminalWindow base; contrato C3/C4 para controles dependientes de sesión"
    trigger: "La ventana se muestra sin sesión activa"
    logic: "IF sessionActive es false THEN marcar aria-disabled='true' los controles dependientes de sesión e ignorar clic/Enter/Espacio."
    violation: "Ningún control dependiente de sesión actúa sin sesión activa."
    source: "FR2.4, NFR3; AC2.1.3; interaction-spec.md (controles deshabilitados)"

  - id: BR7.5
    statement: "La cabecera base muestra [> Iniciar] (aria-label 'Iniciar sesión de terminal', aria-haspopup=menu, aria-expanded) y el título h2 'Terminal del agente'; es el primer elemento enfocable de la ventana."
    category: constraint
    applies_to: "AgentTerminalHeader base; TerminalWindow"
    trigger: "La ventana se renderiza"
    logic: "IF la cabecera base se renderiza THEN incluir el botón [> Iniciar] y el h2; el orden de tabulación empieza por [> Iniciar]."
    violation: "El arranque de sesión es siempre alcanzable por teclado."
    source: "FR7.1; AC2.1.1; interaction-spec.md (AgentTerminalHeader)"
```

## Resumen de reglas

| ID | Categoría | Regla (resumen) | Origen |
|---|---|---|---|
| BR1.1 | validation | Allowlist exacta: `''`, `opencode`, `claude`, `kiro-cli`, sin recorte ni mayúsculas | FR1.1/FR1.2, AC1.1.1/1.1.2/1.1.4, Q1 |
| BR1.2 | authorization | Rechazo 400 RFC 9457 y revalidación en `TerminalSession` | FR1.2/FR1.3, AC1.1.3/1.1.4 |
| BR1.3 | policy | `command` vacío/ausente abre solo el shell | FR1.1, AC1.1.2 |
| BR1.4 | policy | Lanzador permitido inicia sesión (start previo detenido) | FR1.1/FR2.2, AC1.1.1/AC2.1.2 |
| BR1.5 | policy | Pruebas de servidor de allowlist (permitidos y rechazados) | FR1.4/NFR1, AC1.1.5 |
| BR1.6 | authorization | Origen/token en lecturas y escrituras; 403 sin tocar el PTY | NFR2, AC1.1.6 |
| BR1.7 | policy | Sin secretos/tokens ni detalles internos en errores y logs | NFR2, AC1.1.7 |
| BR2.1 | validation | Límites de cuerpo, JSON inválido 400, `cols`/`rows` acotados, `cwd` por defecto | C1 (regla técnica) |
| BR2.2 | calculation | `GET /api/agent` compone `AgentState` en un ciclo; SSE solo data/state/files | FR3.1/FR3.3, AC3.1.1/AC3.2.1 |
| BR2.3 | policy | Sesión PTY única; sobrevive al desmontaje; solo `stop` la detiene | FR2.2, AC1.1.1 |
| BR2.4 | policy | PTY no disponible: `available=false`, 501, ventana operativa | FR2.2/NFR4, AC2.1.4 |
| BR2.5 | calculation | Buffer 400 KB, throttle 25 ms, hasta 10 archivos abribles | FR2.2/FR3.1, AC2.1.2 |
| BR2.6 | constraint | `input` sin sesión → 409; con sesión → 200 y escribe en PTY | C1 (regla técnica) |
| BR2.7 | policy | `stop` → 200 con info; fallo → 500 RFC 9457 | C1 (regla técnica) |
| BR2.8 | policy | Fin del proceso PTY: aviso, `running=false`, `exitCode`, evento state | NFR4 (regla técnica) |
| BR2.9 | calculation | `GET /api/agent/files` con `sameOrigin` devuelve la misma lista que `AgentState.files` | C1 (regla técnica) |
| BR3.1 | calculation | Contexto del intent activo desde `aidlc-state.md` | FR3.3, AC3.2.1 |
| BR3.2 | calculation | Gate pendiente = etapa `[?]`; `[R]` y otros no cuentan; `id` y `stage` son el mismo slug | FR4.1/FR4.2, AC3.2.1, Q3 |
| BR3.3 | calculation | Artefacto = `.md` más reciente de la carpeta de la etapa (en Construction, entre `construction/<unit>/<stage>/` de todas las unidades), confinado | FR3.5, AC3.3.1–3.3.3, Q4 |
| BR3.4 | calculation | `gateState`: ok / manual / unreadable | FR4.2/FR4.3, AC3.2.5, Q5 |
| BR3.5 | calculation | `contextState`: ok / no-intent / unreadable | FR3.3/NFR4, AC3.2.5 |
| BR3.6 | constraint | Confinamiento de artefactos y lectura sin mutar el intent | NFR2 |
| BR4.1 | calculation | RAM y CPU por delta de `os.cpus()`; primer `cpuPct=null` | FR3.1, AC3.1.1, Q2 |
| BR4.2 | calculation | Muestra parcial `null`/`n/d` y fallo total `available=false` sin error | FR3.2/NFR4, AC3.1.1/3.1.3 |
| BR4.3 | constraint | Métricas en el mismo ciclo de estado, sin endpoint/polling/SSE propios | FR3.1/NFR5, AC3.1.1 |
| BR5.1 | policy | Menú Iniciar: lanzadores permitidos, último marcado, historial | FR2.1/FR6.2, AC2.1.1/AC6.1.1 |
| BR5.2 | constraint | Con sesión activa, lanzadores deshabilitados; menú sigue para historial | FR2.1 (interaction-spec) |
| BR5.3 | policy | Flujo de inicio y guardado del último lanzador | FR2.2/FR2.3/FR6.1, AC1.2.1/AC2.1.2/AC6.1.1 |
| BR5.4 | policy | Fallo de inicio: sin sesión falsa; acción según tipo de error | FR1.3/FR2.2/NFR4, AC1.2.2/AC2.1.4 |
| BR5.5 | constraint | Teclado y ARIA del menú Iniciar | NFR3 (interaction-spec) |
| BR5.6 | policy | Historial más reciente primero; inserta sin enviar; vacío/carga | FR6.2/FR6.4, AC2.1.1/AC6.1.2/AC6.2.1/AC6.2.3 |
| BR5.7 | policy | Registro de comandos enviados; tope 20; sin salida/archivos/secretos | FR6.2/6.3/NFR2, AC6.1.3–AC6.2.4 |
| BR5.8 | policy | Clave `aidlc-viewer:terminal:<space>:<projectKey>` (de `/api/overview`, saneada) y degradación de localStorage | FR6.1/6.4/NFR4, AC6.1.1/6.1.2/6.2.3, C3 |
| BR6.1 | calculation | Normalización y clasificación de errores base de U1 (`allowlist`, `connection`, `session-start`, `unknown`) según C4 | FR1.3/NFR2/NFR4, AC1.2.2/1.2.3, C4 |
| BR6.2 | policy | Acción y foco de `Reintentar`/`Elegir lanzador` por tipo base; `state-load`/`metrics-load` como extensión de U2 (C4) | FR1.3/FR2.2/NFR3/NFR4, AC1.2.3/AC2.1.4, C4 |
| BR6.3 | policy | Alertas inline `role=alert`, copy exacto, sesión previa intacta | FR1.3/NFR3/NFR4, AC1.2.2/AC2.1.4 |
| BR6.4 | policy | Carga/ocupado, textos de carga, aviso de 5 s y reintento manual (acción `state-load` de U2, C4) | FR2.4/NFR4, AC2.1.5, C4 |
| BR6.5 | policy | SSE compartido (`data`/`state`/`files`/`edited`/`change`), refresco deduplicado y refresco fallido manual | FR3.1/NFR5, AC3.1.1, C2 |
| BR7.1 | constraint | Estructura, roles, landmarks, foco inicial y contraste de la ventana base | NFR3 (interaction-spec) |
| BR7.2 | calculation | `sessionActive` independiente de `sessionState`; `partial` no es un valor de `sessionState` | FR2.4, AC2.1.3, C3 |
| BR7.3 | policy | Estados `idle`/`loading`/`active`/`error` de `TerminalXtermArea` y su copy | FR2.2/NFR3/NFR4, AC2.1.2/2.1.4/2.1.5 |
| BR7.4 | constraint | Controles dependientes de sesión con `aria-disabled` sin sesión | FR2.4/NFR3, AC2.1.3 |
| BR7.5 | constraint | Cabecera base: `[> Iniciar]` y título `h2`; primer foco | FR7.1, AC2.1.1 |
