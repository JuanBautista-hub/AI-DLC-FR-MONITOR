# Diseño de seguridad — NFR Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/security-requirements.md` (NFR2.1–NFR2.7; modelo de amenazas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/performance-requirements.md` (NFR5.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/tech-stack-decisions.md` (NFR6.3, NFR3.x, NFR4.x, NFR1.x)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (F2.6–F2.8 apertura de artefacto; F4.3–F4.5 comandos rápidos; F5 errores)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/frontend-components.md` (contratos, copy exacto, integración con U1 y visor)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1, C3, C4, C6; contrato existente del visor `/api/file`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/nfr-design-questions.md` (Q1 = A, Q2 = A)

## Principios y modelo de seguridad de U2

U2 es una superficie de UI local (Chrome/Edge en Windows, servidor en `127.0.0.1`) que no añade backend, sesiones, criptografía ni almacenamiento propios. Su diseño de seguridad es **defensa en profundidad en la frontera del navegador**, con las garantías de fondo ya existentes (confinamiento de artefactos en `TerminalContextProvider` de U1 y en `GET /api/file` del visor; autorización `sameOrigin`/`x-viewer-token` de U1/backend) intactas:

1. **Mínima superficie**: U2 no añade endpoints, rutas HTTP, dependencias runtime (`Q2 = A` de NFR Requirements y de NFR Design), cookies, `localStorage` ni telemetría (`Q3 = A` de NFR Requirements). La única navegación nueva es Router a `/workspace` con el `path` del artefacto y `returnTo` restringido.
2. **Capacidad en lugar de texto libre**: `[Revisar artefacto]` solo puede emitir el `artifactPath` del Gate seleccionado efectivo con `artifactExists=true`; las respuestas rápidas solo envían literales fijos del catálogo.
3. **Salida segura por construcción**: Angular escapa la interpolación; no se usa `innerHTML`, `bypassSecurityTrust*` ni construcción de HTML/URLs desde el estado.
4. **Fallos genéricos y seguros**: alertas con copy fijo en español, sin `detail` crudo, stack traces, tokens ni secretos.

## Controles de diseño por requisito

| NFR | Control de diseño | Dónde se aplica | Verificación (sin dependencias nuevas, Q2 = A) |
|---|---|---|---|
| NFR2.1 | **Confinamiento en dos capas**: (a) `ReviewArtifactButtonComponent` solo se habilita con `sessionActive && gateState==='ok' && gate.artifactPath` no vacío y `artifactExists===true`, y emite ese `artifactPath`; (b) `TerminalWindow.openArtifact(path)` verifica que `path` coincide exactamente con el `artifactPath` del Gate seleccionado efectivo, lo normaliza (`\`→`/`, recorte) y lo valida con la comprobación de ruta de documento segura existente del visor (`isSafeDocumentPath`); si falla, muestra `Solo se pueden abrir rutas del proyecto.` y no navega; la lectura final la confina `GET /api/file` (dueño: visor, sin cambios). U2 nunca llama a `/api/file` ni a `/api/agent/file` directamente. | `ReviewArtifactButtonComponent`, `TerminalWindowComponent.openArtifact`, `SelectedDocumentService` + `Router` | Specs de componente: botón deshabilitado si falta `artifactPath`/`artifactExists=false`; `openArtifact` ignora rutas que no coinciden con el Gate seleccionado; ruta con `..`, absoluta, vacía o con `\` fuera de patrón → alerta y 0 navegaciones; ruta válida → `SelectedDocumentService.select` + `Router.navigate(['/workspace'], …)` |
| NFR2.2 | **Errores y textos seguros**: todas las alertas, confirmaciones, tooltips y `aria-label` usan constantes de copy en español (`TERMINAL_COPY`/constantes de U2) y campos seguros del estado (`stage`, `intent`, `phase`, `N` de Gates). Un fallo de `GET /api/agent` se traduce a `TerminalProblem { type: 'state-load', message: 'No se pudo cargar el estado de la terminal.' }` sin `detail` crudo; el fallo de envío de respuesta usa `No se pudo enviar la respuesta. El texto escrito en la línea de entrada de xterm se conserva para reintentar.`; nunca se registran tokens/secretos en consola desde componentes de U2 (sin `console.log` nuevo). | `TerminalWindowComponent`, `QuickCommandBarComponent`, `WaitingNoticeBarComponent`, `ReviewArtifactButtonComponent` | Specs con problemas simulados que contienen JSON/stack/token en `detail`: el DOM no contiene esos textos; comprobación de que las alertas coinciden con el copy exacto; revisión sin `console.*` con datos de estado |
| NFR2.3 | **Cero persistencia y telemetría propias (Q3 = A)**: U2 no accede a `localStorage`/`sessionStorage`/`document.cookie` ni envía analítica; solo invoca `TerminalPreferencesStore` de U1 para registrar el comando enviado (historial de 20, namespace de U1, sin salida/archivos/secretos). Las únicas llamadas de red son las existentes de U1 (`GET /api/agent` por su ciclo, `POST /api/agent/input` al responder) y la carga del visor (`GET /api/file`) tras navegar. | `TerminalWindowComponent` (solo `TerminalPreferencesStore`), resto de componentes sin servicios | Revisión de imports (sin `localStorage`/`fetch`/`HttpClient` en componentes nuevos); spies de `TerminalApiClient`/`HttpClient` que confirman 0 llamadas nuevas; inspección de claves de `localStorage` limitada a las de U1 |
| NFR2.4 | **Autorización existente intacta**: U2 consume `TerminalApiClient` de U1 (mismas cabeceras `sameOrigin`/`x-viewer-token` del pipeline existente); no crea rutas ni saltos de autenticación; la navegación al visor conserva la autorización actual de `/api/file`; la allowlist de `returnTo` solo admite rutas internas conocidas. | `TerminalWindowComponent.sendResponse`, `openArtifact`, `WorkspaceViewComponent.returnToList()` | Revisión: sin `HttpClient` directo en componentes de U2; specs de que las respuestas usan el pipeline FIFO de U1; prueba de `returnToList` con `/terminal` y con valor no permitido (`/intents`) |
| NFR2.5 | **Saneamiento e inyección**: interpolación Angular en todas las plantillas; sin `innerHTML`/`bypassSecurityTrust*`/`eval`; los comandos y su texto provienen del catálogo fijo `quick-commands.ts` (`Approve`, `Looks correct`, `continue`, prefijo `Request Changes: `) y no de campos del estado; `aria-label`/`title`/tooltips se construyen con copy fijo + campos seguros; la ruta de artefacto se normaliza y valida antes de navegar. | Todos los componentes nuevos; `TerminalWindowComponent` | Specs con `stage`/`intent`/`phase` que contienen `<script>`, comillas o `|`: se renderizan como texto sin nodos HTML nuevos; búsqueda de `innerHTML`/`bypassSecurityTrust` en código nuevo (0 coincidencias); comandos enviados ∈ catálogo fijo |
| NFR2.6 | **Navegación segura sin redirección abierta**: `openArtifact` solo navega a `/workspace` con `queryParams { path, returnTo: '/terminal', intent?, phase?, stage? }` (Router interno; sin `window.open`/`window.location` construidos con estado); `WorkspaceViewComponent.returnToList()` acepta como destinos solo `/pipeline`, `/codekb`, `/terminal` e `/intents` (cualquier otro valor cae a `/intents`). | `TerminalWindowComponent.openArtifact`, `WorkspaceViewComponent.returnToList()` | Specs de `openArtifact` (parámetros exactos, sin URLs externas); specs de `returnToList` con `/terminal` → `/terminal` y con `https://evil.example` → `/intents`; revisión sin `window.location`/`window.open` en U2 |
| NFR2.7 | **Comandos rápidos acotados**: `QuickCommandBar` emite `respond(label)`/`insertToXterm('Request Changes: ')` solo para los cuatro botones fijos; `sendResponse` obtiene el texto literal del catálogo (`Approve`, `Looks correct`, `continue`) y encola `texto + '\r'` por el pipeline FIFO de U1 con un `POST /api/agent/input`; `insertRequestChanges` solo inserta el prefijo sin enviar y enfoca xterm; el fallo de envío muestra la alerta exacta y conserva la línea redactada en xterm. | `QuickCommandBarComponent`, `TerminalWindowComponent.sendResponse`/`insertRequestChanges`/`recordCommand` | Specs: `respond`/`insertToXterm` solo emiten valores fijos; espía de `api.input` recibe `Approve\r`/`Looks correct\r`/`continue\r` o el prefijo tecleado; prueba de error con alerta exacta y línea de xterm intacta |

## Modelo de amenazas y mitigaciones

| Amenaza | Vector | Control de U2 | Confianza residual |
|---|---|---|---|
| Escape de ruta al abrir un artefacto del Gate | `artifactPath` manipulado en estado o en el DOM | Solo se abre el `artifactPath` del Gate seleccionado con `artifactExists=true`; normalización + `isSafeDocumentPath`; confinamiento final en `/api/file` (visor) | El backend/visor sigue siendo la frontera última de lectura |
| Redirección abierta | `returnTo` con URL externa o manipulada | Allowlist interna en `WorkspaceViewComponent.returnToList()` y fallback `/intents`; `returnTo` fijo `/terminal` desde U2 | Bajo: solo rutas internas |
| XSS en etiquetas dinámicas | `stage`, `intent`, `phase` con HTML/atributos | Interpolación Angular escapada; sin `innerHTML`/`bypassSecurityTrust`; copy y comandos constantes | Bajo |
| Fuga de tokens/secretos | Mensajes de error con `detail` crudo, logs | Copy fijo seguro; `state-load` sin `detail` crudo; sin `console.*` de estado/tokens | Bajo; tokens solo en cabecera del pipeline de U1 |
| Inyección de comandos en el PTY desde la UI | Datos del estado enviados como comando o texto libre | `respond` limitado a literales del catálogo; `Request Changes` solo inserta prefijo; la entrada libre es la del operador en xterm (U1) | Bajo; allowlist/PTY son de U1 |
| Persistencia/telemetría no deseada | `localStorage`/cookies/analítica | Sin almacenamiento ni telemetría en U2; solo historial de U1 (20 comandos, sin salida/archivos/secretos) | Bajo |
| Bypass de autorización | Endpoints o cabeceras nuevas | U2 no añade endpoints ni `HttpClient` directo; reutiliza `TerminalApiClient`/visor con su auth | Bajo |
| DoS/abuso local | Ráfagas de clics en respuestas | 1 `POST /api/agent/input` por activación; sin temporizadores ni reintentos automáticos; estado ocupado breve en el botón | Aceptado en herramienta local de un operador |

## Cifrado, cabeceras y secretos

- **En tránsito**: HTTP local en `127.0.0.1` (`requirements.md` Constraints; `technology-stack.md`); U2 no añade llamadas externas ni cambia el transporte ni las cabeceras del servidor.
- **En reposo**: U2 no escribe datos; el historial de preferencias de U1 reside en `localStorage` del navegador local y excluye salida, archivos, tokens y secretos (`NFR2.4` de U1).
- **Secretos**: ninguno nuevo en U2; el token `x-viewer-token` sigue gestionado por el pipeline de U1 y no se muestra ni se registra.
- **Cabeceras de seguridad**: no es una superficie nueva del servidor; se heredan las del backend/visor sin cambios.

## Estrategia de validación de entradas

- La única entrada "de datos" de U2 es el `AgentState` que llega de U1 y que se trato como dato tipado (`AgentState`/`GatePending`/`AidlcContext`); los textos dinámicos se escapan al interpolar; los campos que se usan en nombres accesibles/tooltips son de copy fijo parametrizado por `stage`/`intent`/`phase`/`N`.
- La ruta de artefacto se valida en `openArtifact` (coincidencia con el Gate seleccionado, normalización, ruta de documento segura) antes de cualquier navegación.
- Los comandos rápidos no aceptan texto libre: solo las cuatro etiquetas fijas y el prefijo fijo de `Request Changes`.

## Cumplimiento y auditoría

- Sin requisitos regulatorios ni de cumplimiento en el alcance (`requirements.md` Out of scope; `security-requirements.md`). U2 no añade auditoría, retención ni telemetría; la trazabilidad de acciones sigue en el registro AI-DLC del proyecto (no gestionado por la UI).
- **Verificación de accesibilidad sin dependencias nuevas (Q2 = A de NFR Design)**: pruebas de componente (roles/ARIA/foco/teclado/contraste por tokens), escenarios BDD y revisión manual en local; no se añade `axe-core` ni otro verificador automático ni paso de CI nuevo.
