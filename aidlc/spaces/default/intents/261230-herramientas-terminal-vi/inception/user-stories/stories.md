# Historias de usuario — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes y enfoque

- **Requisitos de origen**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR6).
- **Contexto del sistema**: `aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md` y `aidlc/spaces/default/codekb/aidlc-viewer/component-inventory.md`.
- **Prácticas y postura de calidad**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`.
- **Persona**: única persona `operador-desarrollador local` (ver `personas.md`).
- **Agrupación**: por capacidad funcional (FR1–FR8), una sección por capacidad.
- **Granularidad**: una historia por capacidad cuando cabe en 1–3 días; las capacidades con resultados heterogéneos se dividen en historias independientes (FR1, FR3, FR4, FR5, FR6 y FR7).
- **Prioridad**: MoSCoW según el alcance aprobado. Must Have: allowlist, walking skeleton, chip CPU/RAM, contexto AI-DLC con chips de Gate y `[Revisar artefacto]`, aviso de espera y consistencia de ventana/menús. Should Have: herramientas de xterm, historial de comandos y base E2E con Playwright. La consistencia de ventana/menús (FR7, US7.1–US7.5) se clasifica como Must Have por ser requisito funcional de `requirements.md` y condición necesaria para los flujos Must Have y la accesibilidad; como `scope-document.md` no le asigna fila SC propia, su prioridad se confirmará en Delivery Planning junto con la frontera MVP.
- **Formato**: `Como operador-desarrollador local, quiero [objetivo], para [beneficio]`, con ID `US{grupo}.{secuencia}`, criterios dados/cuando/entonces (BDD) con ID `AC{historia}.{criterio}` y referencia al FR/NFR que cubren.

## Resumen

| Historia | Capacidad | Prioridad |
|---|---|---|
| US1.1 | Backend valida allowlist de lanzadores en `/api/agent/start` | Must Have |
| US1.2 | La ventana muestra el error de lanzador rechazado | Must Have |
| US2.1 | Walking skeleton: launcher permitido → sesión → terminal | Must Have |
| US3.1 | Chip de estado con CPU/RAM en el header | Must Have |
| US3.2 | Contexto AI-DLC y chips de Gate en el header | Must Have |
| US3.3 | `[Revisar artefacto]` abre el artefacto del Gate seleccionado | Must Have |
| US4.1 | Aviso accesible de "esperando tu respuesta" | Must Have |
| US4.2 | Barra de comandos rápidos para responder separada del aviso | Must Have |
| US5.1 | Búsqueda en la salida de xterm | Should Have |
| US5.2 | Rutas de archivo clicables en la salida de xterm | Should Have |
| US5.3 | Exportar buffer desde el menú de ventana como `.txt` | Should Have |
| US6.1 | Recordar el último launcher en `localStorage` | Must Have |
| US6.2 | Historial reciente de comandos en `localStorage` con degradación | Should Have |
| US7.1 | Header y estructura de ventana consistentes | Must Have |
| US7.2 | Menú de ventana `[⋮]` con acciones consistentes | Must Have |
| US7.3 | Menú Más comandos `[...]` separado del menú de ventana | Must Have |
| US7.4 | Detener sesión desde menú de ventana o cierre con confirmación | Must Have |
| US7.5 | Picture-in-Picture con degradación explícita | Must Have |
| US8.1 | Base de pruebas E2E con Playwright para el flujo crítico | Should Have |

## FR1 — Allowlist de lanzadores en `/api/agent/start`

### US1.1 — Backend valida la allowlist de lanzadores en `POST /api/agent/start`

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que el backend solo acepte los lanzadores permitidos en `/api/agent/start`, para evitar que se inyecten comandos no autorizados en la sesión PTY.
- **Dependencias**: ninguna (prerrequisito de seguridad de US1.2, US2.1 y del resto de historias de sesión).
- **INVEST**: Independiente (solo backend), Negociable, Valiosa (seguridad), Estimable, Pequeña, Testable (pruebas de servidor).
- **Criterios de aceptación**:
  - **AC1.1.1** (feliz): Dado que el servidor local está activo, Cuando el operador envía `POST /api/agent/start` con `command` igual a `opencode`, `claude`, `kiro-cli` o cadena vacía, Entonces la allowlist acepta el valor y la sesión PTY se abre o continúa sin error de validación. [FR1.1, FR1.3]
  - **AC1.1.2** (borde): Dado que `command` es cadena vacía (`""`), Cuando se envía `POST /api/agent/start`, Entonces se abre solo el shell sin inyectar ningún comando. [FR1.1, FR1.3]
  - **AC1.1.3** (error): Dado que `command` no está en la allowlist (por ejemplo `powershell -c ...` o `rm -rf`), Cuando se envía `POST /api/agent/start`, Entonces responde `400 Bad Request` con `application/problem+json` y los campos `type`, `title`, `status`, `detail` e `instance`, y no abre ni modifica la sesión PTY existente. [FR1.2, FR1.3, NFR2]
  - **AC1.1.4** (error/borde): Dado que `command` tiene mayúsculas distintas o caracteres adicionales (por ejemplo `OpenCode` o `claude; algo`), Cuando se envía `POST /api/agent/start`, Entonces se rechaza con `400` RFC 9457 y no se inyecta nada en el shell. [FR1.1, FR1.2, NFR2]
  - **AC1.1.5** (pruebas): Dado que se ejecutan las pruebas del servidor, Cuando se ejecutan los casos de allowlist, Entonces existen pruebas unitarias/de servidor para lanzadores permitidos y rechazados. [FR1.4, NFR1]
  - **AC1.1.6** (seguridad): Dado que el servidor local atiende `/api/agent/start`, Cuando llega una petición con origen no permitido o sin el token de sesión cuando la protección aplica, Entonces se mantienen las protecciones de origen/token existentes y se rechaza la petición sin abrir ni modificar la sesión PTY. [NFR2]
  - **AC1.1.7** (seguridad): Dado que la aplicación gestiona configuración local, Cuando se registran errores o se construyen respuestas de allowlist/estado, Entonces no se exponen secretos ni tokens en logs, URLs ni mensajes visibles. [NFR2]

### US1.2 — La ventana muestra un error claro cuando el lanzador es rechazado

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero ver un mensaje claro en la ventana cuando el backend rechaza un lanzador, para entender qué pasó y reintentar sin perder el estado.
- **Dependencias**: US1.1.
- **INVEST**: Independiente (UI de error), Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC1.2.1** (feliz): Dado que el operador elige un lanzador permitido, Cuando el backend responde éxito, Entonces la ventana continúa sin mensaje de error y abre la sesión. [FR1.3]
  - **AC1.2.2** (error): Dado que `/api/agent/start` responde `400` RFC 9457, Cuando la ventana recibe el error, Entonces muestra un mensaje claro en español con `role="alert"`/`aria-live` y mantiene la ventana operativa sin romper una sesión existente. [FR1.3, NFR3, NFR4]
  - **AC1.2.3** (borde): Dado que la respuesta de error no trae `detail` o no es JSON, Cuando se maneja el error, Entonces se muestra un mensaje genérico claro sin exponer el cuerpo crudo y se ofrece reintentar. [FR1.3, NFR4]

## FR2 — Walking skeleton: launcher permitido → sesión → terminal

### US2.1 — Iniciar una sesión con un lanzador permitido y verla en la terminal

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero iniciar un lanzador permitido desde `[> Iniciar]` y ver la sesión en la terminal, para tener el slice mínimo de extremo a extremo funcionando de verdad (UI → ruta HTTP → PTY → terminal).
- **Dependencias**: US1.1 y US1.2.
- **INVEST**: Independiente como slice vertical, Negociable, Valiosa (valor de extremo a extremo), Estimable, Pequeña (walking skeleton), Testable (BDD + unitarias + E2E base).
- **Criterios de aceptación**:
  - **AC2.1.1** (feliz): Dado que el operador abre `/app/terminal` sin sesión activa, Cuando pulsa `[> Iniciar]` en el header, Entonces se abre el menú de lanzadores con el último lanzador y el historial de comandos si existe. [FR2.1, FR7.1]
  - **AC2.1.2** (feliz): Dado que el operador elige un lanzador permitido (por ejemplo `opencode`), Cuando `/api/agent/start` valida la allowlist y abre el PTY, Entonces la sesión se muestra en la terminal xterm y el último lanzador queda guardado en `localStorage`. [FR2.2, FR2.3, FR6.1, NFR6]
  - **AC2.1.3** (borde): Dado que no hay sesión activa, Cuando se muestra la ventana, Entonces los botones de respuesta rápida y `[Revisar artefacto]` se muestran deshabilitados (`disabled` / `aria-disabled="true"`). [FR2.4, NFR3]
  - **AC2.1.4** (error): Dado que el backend rechaza el lanzador o el PTY no está disponible, Cuando el operador intenta iniciar, Entonces la terminal no muestra una sesión falsa y la ventana presenta el estado de error con opción de reintentar. [FR2.2, FR1.3, NFR4]
  - **AC2.1.5** (borde — cargando): Dado que la ventana está cargando la sesión o el estado inicial, Cuando aún no hay respuesta, Entonces se muestra un estado de carga visible (por ejemplo "Conectando..." con `role="status"`) y los controles dependientes permanecen deshabilitados hasta tener el estado real. [NFR4]

## FR3 — Estado CPU/RAM y contexto AI-DLC en el header

### US3.1 — Chip de estado con CPU/RAM desde `GET /api/agent`

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero ver CPU/RAM en el header, para saber cómo está la máquina mientras corre la sesión sin abrir otra pantalla.
- **Dependencias**: ninguna (se integra en el header de US2.1).
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC3.1.1** (feliz): Dado que el servidor local está activo, Cuando la ventana consulta `GET /api/agent` o recibe su estado/SSE, Entonces la respuesta incluye CPU/RAM obtenidos con el módulo `os` en el mismo ciclo de estado, sin endpoint ni polling separado. [FR3.1, NFR5]
  - **AC3.1.2** (feliz): Dado que CPU/RAM están disponibles, Cuando se actualiza el mismo ciclo de estado, Entonces el header muestra un chip con los valores de CPU y RAM y se actualiza sin bloquear la terminal. [FR3.1, FR3.2]
  - **AC3.1.3** (error/borde): Dado que el módulo `os` no puede obtener métricas o el endpoint falla parcialmente, Cuando la ventana recibe el estado, Entonces el chip degrada con un texto claro (por ejemplo "No disponible") sin romper la ventana ni impedir la sesión. [FR3.2, NFR4]

### US3.2 — Contexto AI-DLC y chips de Gate en el header

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero ver el contexto AI-DLC (intent, fase y etapa) y un chip por Gate pendiente en el header, para ubicar el trabajo y elegir el Gate que quiero atender.
- **Dependencias**: US2.1 (header de la ventana).
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC3.2.1** (feliz): Dado que el intent activo tiene fase y etapa, Cuando se muestra el header de la ventana, Entonces se ve el contexto AI-DLC (intent, fase y etapa) y un chip por cada Gate pendiente. [FR3.3]
  - **AC3.2.2** (feliz): Dado que hay dos o más Gates pendientes, Cuando el operador usa clic, `Enter` o `Espacio` en un chip distinto, Entonces la selección cambia, el chip queda con `aria-pressed="true"` y un indicador visual distinto del color, y el primer Gate de izquierda a derecha queda seleccionado por defecto cuando ninguno está seleccionado. [FR3.4, NFR3]
  - **AC3.2.3** (borde): Dado que el foco se mueve con Tab desde un chip seleccionado hacia `[Revisar artefacto]`, Cuando cambia el foco sin activar otro chip, Entonces la selección persiste y no cambia solo por tabular. [FR3.4, NFR3]
  - **AC3.2.4** (borde): Dado que el intent no tiene Gates pendientes, Cuando se muestra el header, Entonces se muestra `[Gate: sin gates]` sin chips y los controles asociados quedan deshabilitados. [FR3.3, FR3.5, FR4.2, NFR4]
  - **AC3.2.5** (borde): Dado que no hay intent activo o `aidlc-state.md` no se puede leer, Cuando se muestra el header, Entonces se muestra el texto de reserva `"Sin intent activo"` o `"Contexto no disponible"` según corresponda y la ventana de terminal continúa operativa. [FR3.3, NFR4]

### US3.3 — `[Revisar artefacto]` abre el artefacto del Gate seleccionado

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que `[Revisar artefacto]` abra el artefacto del Gate seleccionado, para revisar el documento antes de responder sin salir del visor.
- **Dependencias**: US3.2.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC3.3.1** (feliz): Dado que hay un Gate pendiente seleccionado y su artefacto asociado existe, Cuando el operador pulsa `[Revisar artefacto]`, Entonces se abre el artefacto correspondiente en el visor. [FR3.5]
  - **AC3.3.2** (feliz/borde): Dado que hay dos Gates pendientes y el operador seleccionó el segundo chip, Cuando pulsa `[Revisar artefacto]`, Entonces se abre el artefacto del Gate seleccionado, no el primero. [FR3.4, FR3.5]
  - **AC3.3.3** (error/borde): Dado que no hay Gate pendiente o el Gate seleccionado no tiene artefacto asociado, Cuando se muestra la ventana, Entonces `[Revisar artefacto]` permanece deshabilitado (`disabled` / `aria-disabled="true"`) con tooltip explicativo y no abre nada. [FR3.5, NFR3, NFR4]

## FR4 — Aviso de "esperando tu respuesta"

### US4.1 — Aviso accesible de "esperando tu respuesta"

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero un aviso accesible cuando el agente espera mi respuesta, para atender Gates sin aprobar a ciegas.
- **Dependencias**: US2.1 y US3.2.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC4.1.1** (feliz): Dado que hay una sesión activa y al menos un Gate pendiente detectado, Cuando la ventana actualiza el estado, Entonces muestra la barra de aviso con `aria-live="polite"` debajo de la barra de comandos rápidos y encima de la barra de búsqueda de xterm, con un chip por Gate en el header. [FR4.1, NFR3]
  - **AC4.1.2** (borde): Dado que no hay sesión activa, Cuando se muestra la ventana, Entonces se ve `[Gate: sin gates]`, no se muestra el aviso y los chips aparecen al abrir sesión y detectar Gates pendientes. [FR4.2]
  - **AC4.1.3** (borde): Dado que no se puede detectar un Gate claro en `aidlc-state.md`, Cuando se evalúa el estado, Entonces se muestra el indicador "Gate no detectado" y los chips de respuesta quedan habilitados en modo manual. [FR4.3, NFR4]
  - **AC4.1.4** (borde de accesibilidad): Dado que el aviso cambia de estado, Cuando se anuncia, Entonces los cambios se comunican por la región `aria-live="polite"` y no solo por color. [FR4.1, NFR3]

### US4.2 — Barra de comandos rápidos para responder separada del aviso

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero responder con `Approve`, `Request Changes`, `Looks correct` o `Continue` desde la barra de comandos rápidos, para contestar al agente con un clic sin mezclar el texto del aviso.
- **Dependencias**: US4.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC4.2.1** (feliz): Dado que hay sesión activa y un Gate pendiente, Cuando el operador pulsa `Approve`, `Looks correct` o `Continue` en la barra de comandos rápidos, Entonces la respuesta se envía de inmediato a la sesión y se confirma en `aria-live="polite"`; y Cuando pulsa `Request Changes`, Entonces se inserta el prefijo `Request Changes: ` en la línea de entrada de `xterm` sin enviarlo, el foco pasa a `xterm` y el envío ocurre cuando el operador completa el texto y pulsa `Enter`; en todos los casos el texto del aviso `aria-live` no se mezcla con los controles. [FR4.4, FR4.1]
  - **AC4.2.2** (borde): Dado que no hay sesión activa, Cuando se muestra la barra de comandos rápidos, Entonces los cuatro botones de respuesta están deshabilitados (`disabled` / `aria-disabled="true"`) con explicación. [FR2.4, FR4.4, NFR3]
  - **AC4.2.3** (error/borde): Dado que la sesión no está disponible o el envío falla, Cuando el operador intenta responder, Entonces se muestra un estado de error claro y no se pierde el contenido que el operador escribió. [FR4.4, NFR4]

## FR5 — Herramientas de xterm

### US5.1 — Búsqueda en la salida de xterm

- **Prioridad**: Should Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero buscar texto en la salida de la terminal con siguiente/anterior y resaltado, para encontrar información en sesiones largas sin recorrer el buffer a mano.
- **Dependencias**: US2.1 (sesión y xterm activos).
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC5.1.1** (feliz): Dado que hay una sesión activa con salida, Cuando el operador escribe un término en la barra de búsqueda superior, Entonces xterm resalta las coincidencias y permite ir a la siguiente y a la anterior. [FR5.1, NFR3]
  - **AC5.1.2** (borde): Dado que el término no tiene coincidencias, Cuando se busca, Entonces la barra indica que no hay resultados sin cerrar la sesión ni bloquear la terminal. [FR5.1, NFR4]
  - **AC5.1.3** (borde): Dado que el operador usa teclado, Cuando enfoca la búsqueda o la cierra con `Escape`, Entonces la barra tiene etiqueta visible y accesible y devuelve el foco a la terminal. [FR5.1, NFR3]

### US5.2 — Rutas de archivo clicables en la salida de la terminal

- **Prioridad**: Should Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que las rutas de archivo del proyecto en la salida sean clicables y abran el archivo en el visor, para revisar lo que menciona el agente sin copiar y pegar rutas.
- **Dependencias**: US2.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC5.2.1** (feliz): Dado que la salida contiene una ruta de archivo del proyecto, Cuando el operador la activa con clic o teclado, Entonces se abre el archivo en el visor del proyecto. [FR5.2, NFR3]
  - **AC5.2.2** (borde): Dado que la salida contiene una ruta fuera del proyecto o con escape de raíz, Cuando se evalúa como enlace, Entonces no se abre y la terminal sigue operativa. [FR5.2, NFR2]
  - **AC5.2.3** (error/borde): Dado que la ruta no existe o no es accesible, Cuando se intenta abrir, Entonces se muestra un aviso claro sin romper la sesión. [FR5.2, NFR4]

### US5.3 — Exportar buffer desde el menú de ventana como `.txt`

- **Prioridad**: Should Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero exportar el buffer de la terminal como archivo `.txt` desde el menú de ventana, para guardar o compartir la salida de la sesión.
- **Dependencias**: US2.1 y US7.2 (menú de ventana).
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC5.3.1** (feliz): Dado que hay salida en la terminal, Cuando el operador elige Menú de ventana → Exportar buffer, Entonces se descarga un archivo de texto plano `.txt` con el buffer actual y se anuncia el resultado con `aria-live`. [FR5.3, NFR3]
  - **AC5.3.2** (error): Dado que el navegador bloquea o falla la descarga, Cuando se intenta exportar, Entonces se muestra un aviso de error claro y la sesión continúa. [FR5.3, NFR4]
  - **AC5.3.3** (borde): Dado que la barra de búsqueda está visible, Cuando se revisa su interfaz, Entonces no se ofrece "Exportar buffer" en ella, solo en el menú de ventana. [FR5.3]

## FR6 — Historial y último launcher en `localStorage`

### US6.1 — Recordar el último launcher usado en `localStorage`

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que el visor recuerde el último lanzador que usé, para retomar mi agente habitual con un clic.
- **Dependencias**: US2.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC6.1.1** (feliz): Dado que el operador inicia una sesión con un lanzador permitido, Cuando la sesión se abre, Entonces el último lanzador queda guardado en `localStorage` y aparece como opción destacada al abrir de nuevo el menú Iniciar. [FR2.3, FR6.1]
  - **AC6.1.2** (borde): Dado que `localStorage` no está disponible o está corrupto, Cuando se abre el menú Iniciar, Entonces el menú sigue operativo sin bloquear el inicio. [FR6.4, NFR4]
  - **AC6.1.3** (borde): Dado que el operador usa la terminal, Cuando se inspecciona `localStorage`, Entonces no contiene salida de terminal ni archivos. [FR6.3, NFR2]

### US6.2 — Historial reciente de comandos en `localStorage` con degradación

- **Prioridad**: Should Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero ver un historial de comandos recientes con límite en el menú de inicio, para reutilizar respuestas y comandos frecuentes sin volver a escribirlos.
- **Dependencias**: US2.1 y US6.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC6.2.1** (feliz): Dado que el operador envía comandos en la sesión, Cuando vuelve a abrir el menú Iniciar, Entonces ve el historial de los últimos 20 comandos enviados (más reciente primero). [FR6.2]
  - **AC6.2.2** (borde): Dado que el historial tiene 20 comandos, Cuando se añade un comando nuevo, Entonces se descarta el más antiguo y se conservan los 20 más recientes con el nuevo primero. [FR6.2, NFR4]
  - **AC6.2.3** (error): Dado que el historial en `localStorage` está corrupto o no disponible, Cuando se carga el menú, Entonces se muestra historial vacío sin bloquear el inicio ni borrar el último lanzador válido. [FR6.4, NFR4]
  - **AC6.2.4** (borde): Dado que se guarda historial, Cuando se inspecciona `localStorage`, Entonces no se persiste salida de terminal ni archivos. [FR6.3, NFR2]

## FR7 — Ventana de terminal y menús consistentes

### US7.1 — Header y estructura de ventana consistentes

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que la ventana de la terminal mantenga un header y una estructura consistentes, para encontrar siempre los mismos controles en el mismo lugar.
- **Dependencias**: US2.1, US3.1 y US3.2.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC7.1.1** (feliz): Dado que la ventana del agente está abierta, Cuando se muestra el header, Entonces incluye `[> Iniciar]`, título, chip CPU/RAM, chips de Gate y contexto AI-DLC, `[Revisar artefacto]` y controles `[-][#][PiP][x][⋮]`, con encabezado `h2` único y landmarks `header`/`main`. [FR7.1, NFR3]
  - **AC7.1.2** (borde): Dado que la ventana se redimensiona o minimiza, Cuando cambia el tamaño, Entonces la estructura sigue siendo usable y la terminal xterm se ajusta sin solaparse. [FR7.1, NFR3]
  - **AC7.1.3** (feliz — `[-]`): Dado que la ventana flotante está visible, Cuando el operador pulsa `[-]`, Entonces la ventana se minimiza manteniendo la sesión PTY activa e intacta y ofrece un control visible para restaurarla. [FR7.1]
  - **AC7.1.4** (feliz — `[#]`): Dado que la ventana flotante está visible, Cuando el operador pulsa `[#]`, Entonces la ventana se maximiza o restaura a su tamaño anterior con un efecto visible en el layout de la terminal. [FR7.1]
  - **AC7.1.5** (accesibilidad): Dado que se muestra la ventana de terminal, Cuando se evalúan contraste y foco, Entonces el texto cumple contraste mínimo 4.5:1 y los componentes 3:1, y todos los controles tienen foco visible. [FR7.1, NFR3]

### US7.2 — Menú de ventana `[⋮]` con acciones consistentes

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que `[⋮]` abra el menú de ventana con Exportar buffer, Copiar selección, Limpiar terminal y Detener sesión, para tener las acciones de la ventana en un solo lugar claro.
- **Dependencias**: US2.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC7.2.1** (feliz): Dado que la ventana está abierta, Cuando el operador pulsa `[⋮]`, Entonces se abre el menú de ventana con `aria-label="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded` y las acciones Exportar buffer, Copiar selección, Limpiar terminal y Detener sesión. [FR7.2, NFR3]
  - **AC7.2.2** (borde): Dado que el menú está abierto, Cuando el operador pulsa `Escape` o selecciona una acción, Entonces el menú se cierra y el foco vuelve a `[⋮]`. [FR7.2, NFR3]
  - **AC7.2.3** (borde): Dado que no hay selección de texto, Cuando se usa Copiar selección, Entonces se informa que no hay selección sin cerrar la sesión. [FR7.2, NFR4]
  - **AC7.2.4** (feliz — Limpiar terminal): Dado que hay una sesión activa, Cuando el operador elige Menú de ventana → Limpiar terminal, Entonces se borran la vista visible y el scrollback de xterm manteniendo la sesión PTY activa e intacta. [FR7.2, NFR4]
  - **AC7.2.5** (feliz — Copiar selección): Dado que hay texto seleccionado en la terminal, Cuando el operador elige Menú de ventana → Copiar selección, Entonces el texto seleccionado se copia al portapapeles y se muestra una confirmación accesible con `aria-live`. [FR7.2, NFR3]
  - **AC7.2.6** (error — portapapeles): Dado que `navigator.clipboard` no está disponible o falla, Cuando el operador usa Copiar selección, Entonces se muestra un aviso de error claro sin romper la sesión. [FR7.2, NFR4]

### US7.3 — Menú Más comandos `[...]` separado del menú de ventana

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que `[...]` en la barra de comandos abra solo Más comandos con los comandos secundarios y atajos, para no confundirlo con el menú de ventana.
- **Dependencias**: US2.1 y US7.2.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC7.3.1** (feliz): Dado que la barra de comandos está visible, Cuando el operador pulsa `[...]`, Entonces se abre solo **Más comandos** con `aria-label="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded` y los comandos/atajos `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version` y `Park`. [FR7.3, NFR3]
  - **AC7.3.2** (borde): Dado que el operador abre Más comandos y luego el menú de ventana, Cuando alterna entre ambos, Entonces solo un menú está abierto a la vez y `Escape` lo cierra devolviendo el foco al botón que lo abrió. [FR7.3, FR7.2, NFR3]

### US7.4 — Detener sesión desde el menú de ventana o cierre con confirmación

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero detener la sesión desde Menú de ventana → Detener sesión o cerrando con `[x]` y confirmando, para evitar cortes accidentales y tener una salida clara.
- **Dependencias**: US2.1 y US7.2.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC7.4.1** (feliz): Dado que hay una sesión activa, Cuando el operador elige Menú de ventana → Detener sesión, Entonces la sesión PTY se detiene y la ventana muestra el estado sin sesión. [FR7.4]
  - **AC7.4.2** (borde): Dado que hay una sesión activa, Cuando el operador pulsa `[x]`, Entonces se abre el diálogo de confirmación con `role="dialog"`/`aria-modal` y solo detiene la sesión si confirma; `Escape` o cancelar la mantienen activa. [FR7.4, NFR3]
  - **AC7.4.3** (error): Dado que la detención falla, Cuando el operador confirma, Entonces se muestra un mensaje claro con opción de reintentar sin ocultar la sesión. [FR7.4, NFR4]

### US7.5 — Picture-in-Picture con degradación explícita

- **Prioridad**: Must Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero que Picture-in-Picture funcione cuando el navegador lo soporta y se deshabilite con explicación cuando no, para que la terminal siga siendo operativa en cualquier caso.
- **Dependencias**: US2.1 y US7.1.
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC7.5.1** (feliz): Dado que el navegador soporta Picture-in-Picture, Cuando el operador pulsa `[PiP]`, Entonces la ventana entra o sale de PiP según corresponda y el control refleja el estado. [FR7.5]
  - **AC7.5.2** (borde): Dado que Picture-in-Picture no está disponible, Cuando se muestra la ventana, Entonces el botón `[PiP]` se muestra deshabilitado con título explicativo y la terminal sigue operativa. [FR7.5, NFR4]

## FR8 — Base de pruebas E2E con Playwright

### US8.1 — Base de pruebas E2E con Playwright para el flujo crítico

- **Prioridad**: Should Have
- **Persona**: operador-desarrollador local
- **Historia**: Como operador-desarrollador local, quiero una base de pruebas E2E con Playwright que recorra el flujo crítico en local, para validar de extremo a extremo que la terminal funciona en un navegador real.
- **Dependencias**: US1.1, US1.2, US2.1, US3.2, US4.1 y US4.2 (pantallas y flujos a recorrer).
- **INVEST**: Independiente, Negociable, Valiosa, Estimable, Pequeña, Testable.
- **Criterios de aceptación**:
  - **AC8.1.1** (feliz): Dado que el proyecto se instala en local, Cuando se ejecuta la suite base de Playwright, Entonces `@playwright/test` está declarado como `devDependency` y la prueba abre `/app/terminal`, inicia con un lanzador permitido, ve la sesión en la terminal, ve el aviso de espera/Gate y responde o revisa el artefacto. [FR8.1, FR8.2]
  - **AC8.1.2** (error/borde): Dado que el flujo crítico no puede ejecutarse en local por falta de navegador o servidor, Cuando se ejecuta Playwright, Entonces el fallo indica claramente la causa y no modifica el workflow de CI actual. [FR8.2, FR8.3, NFR6]
  - **AC8.1.3** (borde): Dado que se ejecuta el workflow actual, Cuando corre en GitHub Actions, Entonces Playwright no se ejecuta en CI en esta primera versión y los gates existentes siguen intactos. [FR8.3, NFR1]
  - **AC8.1.4** (calidad/CI): Dado que se integra un cambio a `main`, Cuando se ejecuta el workflow de CI existente, Entonces se ejecutan `npm run lint`, `npm run format:check:all`, BDD, unitarias Angular y de servidor con piso de 80 % de cobertura de líneas en ambos y los builds, sin ejecutar Playwright en CI en esta primera versión. [NFR1]

## Assumptions & Open Questions

- [assumption] El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist en `/api/agent/start`; a validar en diseño (`requirements.md`, `business-overview.md`, `component-inventory.md`).
- [assumption] El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18; a validar en diseño y construcción (`requirements.md`).
- [assumption] La base E2E con Playwright puede ejecutarse localmente sin servicios externos ni navegador adicional no disponible (`requirements.md`, `team-practices.md`).
- [assumption] `aidlc-state.md` y el estado del intent exponen información suficiente para detectar Gates pendientes y su artefacto asociado; si no, aplica el fallback "Gate no detectado" y el modo manual (`requirements.md`, `business-overview.md`, `component-inventory.md`).
- **Pregunta abierta (diseño)**: el texto exacto de los mensajes de error de allowlist y de los avisos de UI queda a criterio del diseño, respetando español, RFC 9457 y accesibilidad (`requirements.md`).
- **Pregunta abierta (diseño)**: la configuración concreta de Playwright (navegador, puerto y datos de prueba) queda a criterio del diseño siempre que la base E2E sea ejecutable en local (`requirements.md`, `team-practices.md`).
- **Pregunta abierta (construcción)**: confirmar el estado de formato/lint preexistente al construir, porque `main` conserva el workflow anterior hasta integrar el PR (`requirements.md`, `team-practices.md`).
