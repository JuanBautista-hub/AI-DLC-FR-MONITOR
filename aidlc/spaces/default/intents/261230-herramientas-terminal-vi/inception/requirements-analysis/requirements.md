# Requirements — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Intent analysis

El operador que usa el visor localmente realiza trabajo manual repetido al responder gates, lanzar la terminal y monitorear sesiones largas sin aprobar a ciegas (`intent-statement.md`). El objetivo es integrar las mejoras aprobadas para `/app/terminal` en AI-DLC-FR-MONITOR con calidad verificable y sin ampliar el alcance acordado (`scope-document.md`). El visor es una app Angular 20 + servidor Node/Express local; el CodeKB describe la vista de terminal y el componente `AgentTerminalComponent` actuales (`business-overview.md`, `architecture.md`, `code-structure.md`) y las prácticas del equipo confirman BDD/TDD, 80 % de cobertura en Angular y servidor, ESLint + Prettier y Playwright como cuarto nivel permanente (`team-practices.md`).

## Functional requirements

### FR1 — Allowlist de lanzadores en `/api/agent/start`

- **FR1**: el backend valida el lanzador antes de abrir la sesión PTY.
- **FR1.1**: `POST /api/agent/start` acepta solo `opencode`, `claude`, `kiro-cli` y comando vacío (solo shell); cualquier otro valor de `command` se rechaza.
- **FR1.2**: un lanzador no permitido devuelve `400 Bad Request` con cuerpo RFC 9457 `application/problem+json` (`type`, `title`, `status`, `detail`, `instance`) y no abre ni modifica la sesión PTY.
- **FR1.3**: la validación se aplica en el backend (`server/routes/terminal-routes.ts` / `server/services/agent.ts`) antes de inyectar el comando; la ventana muestra el error con mensaje claro.
- **FR1.4**: existen pruebas unitarias/de servidor que cubren lanzadores permitidos y rechazados.

### FR2 — Walking skeleton: launcher permitido → sesión → terminal

- **FR2**: el flujo mínimo de extremo a extremo permite iniciar una sesión con un launcher permitido y verla en la terminal.
- **FR2.1**: el botón `[> Iniciar]` del header abre el menú de launchers con el último launcher y el historial de comandos.
- **FR2.2**: al iniciar un launcher permitido, `/api/agent/start` valida la allowlist y abre la sesión PTY; la terminal muestra la sesión.
- **FR2.3**: el último launcher usado se guarda en `localStorage`.
- **FR2.4**: sin sesión activa, los botones de respuesta y `[Revisar artefacto]` se muestran deshabilitados (`disabled` / `aria-disabled="true"`).

### FR3 — Estado CPU/RAM y contexto AI-DLC en el header

- **FR3**: el header muestra el estado del sistema y el contexto AI-DLC con chips de Gate y `[Revisar artefacto]`.
- **FR3.1**: `GET /api/agent` (respuesta existente o canal de estado/SSE) incluye CPU/RAM del sistema mediante el módulo `os`; se refresca en el mismo ciclo de estado, sin endpoint ni polling separado.
- **FR3.2**: el header muestra un chip de estado con CPU/RAM; si las métricas no están disponibles, degrada sin romper la ventana.
- **FR3.3**: el header muestra el contexto AI-DLC (intent, fase y etapa) y un chip por Gate pendiente.
- **FR3.4**: con dos o más Gates pendientes, el chip seleccionado cambia con clic, `Enter` o `Espacio` (el foco al tabular no cambia la selección) y se marca con `aria-pressed="true"` más un indicador visual distinto del color; por defecto se selecciona el primero de izquierda a derecha y la selección persiste al mover el foco hacia `[Revisar artefacto]`.
- **FR3.5**: `[Revisar artefacto]` abre el artefacto del Gate seleccionado; sin Gate o sin artefacto asociado permanece deshabilitado con tooltip explicativo.

### FR4 — Aviso de "esperando tu respuesta"

- **FR4**: el operador ve un aviso accesible cuando el agente espera su respuesta.
- **FR4.1**: con sesión activa y al menos un Gate pendiente detectado, se muestra la barra de aviso `aria-live="polite"` debajo de la barra de comandos rápidos y encima de la barra de búsqueda de xterm, con un chip por Gate en el header.
- **FR4.2**: sin sesión activa se muestra `[Gate: sin gates]` y no se muestra aviso; los chips y el aviso aparecen al abrir sesión y detectar Gates pendientes.
- **FR4.3**: si no se detecta un gate claro en `aidlc-state.md`, se muestra el indicador "Gate no detectado" y los chips de respuesta quedan habilitados en modo manual.
- **FR4.4**: la barra de comandos rápidos permite responder (`Approve`, `Request Changes`, `Looks correct`, `Continue`) separada del texto del aviso `aria-live`.

### FR5 — Herramientas de xterm

- **FR5**: la terminal ofrece búsqueda, enlaces de rutas y exportación de buffer.
- **FR5.1**: búsqueda en la barra superior del xterm con siguiente/anterior y resaltado.
- **FR5.2**: las rutas de archivo del proyecto en la salida son clicables y abren el archivo en el visor; las rutas fuera del proyecto no se abren.
- **FR5.3**: exportar buffer desde el menú de ventana como descarga de texto plano `.txt`; no se ofrece en la barra de búsqueda.

### FR6 — Historial y último launcher en `localStorage`

- **FR6**: la ventana recuerda el último launcher y los comandos recientes sin persistir datos sensibles.
- **FR6.1**: se guarda el último launcher usado en `localStorage`.
- **FR6.2**: se guarda un historial de comandos recientes enviados con límite (p. ej. últimos 10–20, más reciente primero).
- **FR6.3**: no se persiste en `localStorage` la salida de la terminal ni archivos.
- **FR6.4**: si `localStorage` no está disponible o el historial está corrupto, el menú sigue operativo y muestra el historial vacío sin bloquear el inicio.

### FR7 — Ventana de terminal y menús consistentes

- **FR7**: la ventana de la terminal mantiene una estructura consistente de header, menús y controles.
- **FR7.1**: el header incluye `[> Iniciar]`, título y chip CPU/RAM, chips de Gate y contexto AI-DLC, `[Revisar artefacto]` y controles `[-][#][PiP][x][⋮]`.
- **FR7.2**: `[⋮]` abre el menú de ventana (`aria-label="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded`) con Exportar buffer, Copiar selección, Limpiar terminal y Detener sesión.
- **FR7.3**: `[...]` en la barra de comandos abre solo **Más comandos** (`aria-label="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded`) con comandos secundarios y atajos (`Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park`).
- **FR7.4**: detener la sesión se hace desde el menú de ventana → **Detener sesión**, o cerrando con `[x]` y confirmando en el diálogo.
- **FR7.5**: si Picture-in-Picture no está disponible, el botón se muestra deshabilitado con título explicativo y la terminal sigue operativa.

### FR8 — Base de pruebas E2E con Playwright

- **FR8**: se añade una base de pruebas E2E con Playwright para el flujo crítico.
- **FR8.1**: se añade `@playwright/test` como `devDependency` del proyecto.
- **FR8.2**: la base E2E cubre el flujo crítico de extremo a extremo: abrir `/app/terminal` → iniciar con launcher permitido → sesión visible en la terminal → aviso de espera/Gate → responder o revisar artefacto.
- **FR8.3**: la base E2E es ejecutable en local; el workflow actual no ejecuta Playwright.

## Non-functional requirements

- **NFR1** (Calidad): piso de 80 % de cobertura de líneas en la app Angular y en el servidor verificado en CI; metodología custom con escenarios BDD antes de implementar y prueba unitaria TDD por unidad; ESLint + Prettier en CI; cuatro niveles de prueba (BDD, unitarias Angular, unitarias de servidor y Playwright E2E base) según `team-practices.md`.
- **NFR2** (Seguridad): la allowlist se aplica en backend y rechaza lanzadores no permitidos con `400` RFC 9457 sin abrir sesión; las rutas de archivo clicables se confinan al proyecto; no se exponen secretos ni se persiste salida/archivos en `localStorage`; se mantienen las protecciones de origen/token existentes.
- **NFR3** (Accesibilidad): WCAG 2.1 AA: navegación completa por teclado, foco visible, contraste 4.5:1 en texto y 3:1 en componentes, roles/etiquetas ARIA, estados no comunicados solo por color, `aria-live="polite"` para el aviso, `role="dialog"`/`aria-modal` y cierre con `Escape`.
- **NFR4** (Usabilidad y estados): estados vacío, cargando, éxito, error y parcial definidos para la ventana; degradación clara si falla el endpoint, el módulo `os`, `localStorage` o una API del navegador (p. ej. Picture-in-Picture).
- **NFR5** (Rendimiento): sin SLA numéricos formales; la UI debe ser fluida en local sin bloqueo perceptible; las métricas CPU/RAM se refrescan en el mismo ciclo de estado de `/api/agent` (sin endpoint ni polling separado).
- **NFR6** (Compatibilidad): solo local en Windows con Node >= 18 y Chrome/Edge; sin despliegue, contenedores ni servicios cloud; el frontend nuevo se construye con Angular standalone + signals y la API con RFC 9457 según `team-practices.md` y `scope-document.md`.

## Constraints

- Alcance de trabajo `feature`; alcance funcional Must Have / Should de `scope-document.md`: allowlist, walking skeleton, chip CPU/RAM, contexto AI-DLC en header, aviso de espera; Should: herramientas xterm, historial de comandos, E2E Playwright.
- Una sola persona full-stack Angular + Node, sin plazo ni presupuesto formal, priorizando calidad y orden (`scope-document.md`, `team-practices.md`).
- Backend en Node/Express local (`127.0.0.1:5600`, puerto configurable); sesión PTY única; sin multi-sesión PTY (`business-overview.md`, `architecture.md`).
- UI en Angular 20 standalone + signals, Tailwind + Font Awesome local, textos en español; errores HTTP RFC 9457; cualquier deuda de CommonJS/`strict` se corrige de forma gradual al tocar los archivos (`team-practices.md`).
- El workflow de CI de la rama de trabajo ejecuta lint, formato, BDD, unitarias, coberturas y builds; Playwright se ejecuta en local en esta primera versión (`team-practices.md`).

## Assumptions

- [assumption] El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist en `/api/agent/start`; a validar en diseño.
- [assumption] El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18.
- [assumption] Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos ni navegador adicional no disponible.
- [assumption] `aidlc-state.md` y el estado del intent exponen información suficiente para detectar Gates pendientes y su artefacto asociado; si no, aplica el fallback "Gate no detectado" y el modo manual.

## Out of scope

- Multi-sesión / pestañas PTY en backend (Map de sesiones) (`scope-document.md`).
- Migración completa de `public/` a Angular (`scope-document.md`).
- Despliegue, CI o contenedores nuevos; AWS o servicios cloud (`scope-document.md`).
- Requisitos regulatorios o de cumplimiento (ninguno; `scope-document.md`).
- Ejecución de Playwright en CI en esta primera versión (la base E2E es local; `team-practices.md`, Q6 de `requirements-analysis-questions.md`).

## Open questions

- El CI de la rama de trabajo ya cumple los gates de cobertura/lint/formato, pero `main` conserva el workflow anterior hasta integrar el PR; confirmar el estado de formato/lint preexistente al construir (ver `team-practices.md`).
- El texto exacto de los mensajes de error de allowlist y de los avisos de UI queda a criterio del diseño, respetando español, RFC 9457 y accesibilidad.
- La configuración concreta de Playwright (navegador, puerto y datos de prueba) queda a criterio del diseño siempre que la base E2E sea ejecutable en local.
