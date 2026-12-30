# Decisiones de arquitectura — Domain Design (herramientas-terminal-vi)

> Fuentes: `requirements.md`, `stories.md`, `architecture.md`, `component-inventory.md`, `team-practices.md` y `design-system-mapping.md` del intent `261230-herramientas-terminal-vi`.

## ADR-001: Descomposición de la UI de terminal en componentes standalone bajo un contenedor

**Estado:** Propuesta

### Contexto

`AgentTerminalComponent` ya concentra la ventana flotante, xterm, comandos rápidos, Picture-in-Picture, arrastre y resize (~882 líneas). Las mejoras aprobadas añaden header de dos filas, chip CPU/RAM, contexto AI-DLC, chips de Gate, aviso accesible, búsqueda, menús consistentes, historial y estados/adaptación por ancho de ventana. Mantenerlo todo en un solo componente dificultaría las pruebas y la propiedad clara de cada interacción.

### Decisión

Extraer componentes Angular standalone hijos con responsabilidades del mapeo de diseño (header, chip CPU/RAM, chips de Gate y revisar artefacto, barra de comandos rápidos, barra de aviso, búsqueda, menú Iniciar/historial, menú de ventana, Más comandos, alertas/feedback y área xterm), coordinados por `TerminalWindow` (evolución de `AgentTerminalComponent`) como contenedor. Reutilizar `ConfirmationDialog` y ampliarlo con `cancelLabel` y `errorMessage`.

### Consecuencias

- Positivo: cada componente tiene una responsabilidad y pruebas propias; los estados de accesibilidad y responsive quedan acotados por componente; los componentes hijos son presentacionales y fáciles de probar.
- Negativo: más archivos y contratos de inputs/outputs que mantener; requiere disciplina para no duplicar estado entre componentes.
- Neutral: los servicios Angular se reservan para HTTP/SSE y persistencia, no para reemplazar la orquestación del contenedor.

### Alternativas rechazadas

- **Mantener toda la UI dentro de `AgentTerminalComponent`**: menos archivos, pero concentra demasiadas responsabilidades y hace difícil aislar pruebas de accesibilidad y estados.
- **Sacar toda la lógica a un servicio y dejar un componente mínimo sin hijos presentacionales**: reduce líneas del componente, pero pierde la separación visual y el mapeo directo con la especificación de interacción.

## ADR-002: Allowlist de lanzadores como política backend aplicada en ruta y servicio

**Estado:** Propuesta

### Contexto

Hoy `server/routes/terminal-routes.ts` autoriza por origen/token y `server/services/agent.ts` acepta cualquier `command` y lo inyecta en el PTY. El requisito FR1 exige aceptar solo `opencode`, `claude`, `kiro-cli` y cadena vacía, rechazando el resto con `400` RFC 9457 sin abrir ni modificar la sesión. `command-catalog.ts` no sirve porque cubre runners `/aidlc`.

### Decisión

Crear `TerminalLauncherPolicy` como fuente única de la allowlist y aplicarla en `TerminalHttpApi` antes de llamar al servicio y de nuevo en `TerminalSession` antes de abrir o inyectar en el PTY (defensa en profundidad). El rechazo se responde con `application/problem+json` (`type`, `title`, `status`, `detail`, `instance`) reutilizando `sendProblem`/`sendFailure`.

### Consecuencias

- Positivo: una sola definición de lanzadores permitidos; doble barrera contra inyección; los rechazos siguen el contrato RFC 9457 existente.
- Negativo: el servicio de sesión adquiere una dependencia de la política de lanzadores y debe manejar el rechazo sin tocar la sesión previa.
- Neutral: el catálogo de la UI (`terminal-launchers.ts`) sigue siendo la lista de presentación y debe alinearse con la allowlist backend.

### Alternativas rechazadas

- **Aplicar la allowlist solo en la ruta**: si otro consumidor llamara a `agent.start` directamente, la validación podría omitirse.
- **Aplicar la allowlist solo dentro de `agent.ts`**: la ruta devolvería un error menos específico y la política quedaría enterrada en el servicio de PTY.

## ADR-003: Contrato de estado único extendido para CPU/RAM, contexto AI-DLC y Gates

**Estado:** Propuesta

### Contexto

FR3.1 exige CPU/RAM mediante el módulo `os` en el mismo ciclo de estado de `GET /api/agent`, sin endpoint ni polling separado. El header y los avisos también necesitan contexto AI-DLC, Gates pendientes y artefacto asociado, y el árbol `aidlc/` es la fuente de verdad. Resolver contexto y Gates en el frontend obligaría a duplicar lecturas y confinamiento de rutas.

### Decisión

`TerminalHttpApi` es el único dueño de componer el estado extendido (`sesión + CPU/RAM + contexto AI-DLC/Gates`) en `GET /api/agent`, combinando `TerminalSession`, `SystemMetricsProvider` y `TerminalContextProvider`. `TerminalSession` mantiene su responsabilidad acotada al ciclo PTY/buffer y publica eventos SSE `agent` de salida/estado de sesión, sin depender de `SystemMetricsProvider` ni de `TerminalContextProvider`. `TerminalApiClient` consume los eventos SSE `change` (publicados por el watcher ante cambios en `aidlc-state.md` o artefactos) y `agent` (cuando cambia el estado de sesión) y, ante cualquiera de ellos, re-consulta `GET /api/agent` para refrescar CPU/RAM y contexto/Gates en el mismo ciclo de estado. El evento SSE `agent` no transporta un payload extendido de métricas/contexto.

**Nota de sustitución (Q3):** re-consultar `GET /api/agent` ante los eventos SSE `change`/`agent` sustituye la redacción literal de Q3 (que mencionaba extender también el payload del evento SSE `agent`). Este ajuste evita duplicar la lógica de composición en `TerminalSession` y mantiene a `TerminalHttpApi` como único dueño del estado extendido, en coherencia con el patrón contenedor-presentacional de Q5/ADR-004.

**Ratificación de la persona (gate, 2026-12-30):** la persona aprobó expresamente en el gate re-consultar `GET /api/agent` ante los eventos SSE `agent`/`change` en sustitución de extender el payload del evento SSE `agent` (redacción literal de Q3), manteniendo a `TerminalHttpApi` como único dueño de la composición del estado extendido.

### Consecuencias

- Positivo: un solo compositor del estado extendido y una sola fuente de verdad; el frontend no parsea `aidlc-state.md` ni resuelve rutas de artefactos; la degradación de métricas y contexto viaja en la misma respuesta; el refresco por `change` cubre los cambios de `aidlc-state.md` sin acoplar el PTY a métricas/contexto.
- Negativo: `GET /api/agent` crece en responsabilidad y requiere cuidado con el tamaño/privacidad de la respuesta; cada evento `change` o `agent` de sesión dispara una re-consulta que debe deduplicarse/agruparse para no saturar; el backend debe tolerar lecturas lentas o fallidas de `aidlc-state.md`.
- Neutral: la conexión SSE compartida existente se reutiliza como señal de refresco, no como transporte del estado extendido.

### Alternativas rechazadas

- **Calcular contexto y Gates en la UI consultando overview y archivos**: duplica lógica de parsing y confinamiento en el cliente y aumenta las peticiones.
- **Endpoints nuevos separados para métricas y contexto**: contradice el requisito de no abrir un ciclo de polling separado y multiplica contratos.

## ADR-004: Propiedad del estado en cuatro bloques y flujo presentacional con outputs

**Estado:** Propuesta

### Contexto

El sistema combina sesión PTY única en backend, contexto/Gates derivados de `aidlc-state.md`, estado visual de la ventana y preferencias en `localStorage`. Si varios componentes leen y escriben el mismo estado sin dueño claro aparecen condiciones de carrera y pruebas frágiles.

### Decisión

Asignar un dueño único por tipo de estado: `TerminalSession` (backend) para sesión PTY, buffer y ejecución; `TerminalContextProvider` (backend) para contexto AI-DLC, Gates y artefacto; `TerminalWindow` (frontend contenedor) para estado visual e interacción; `TerminalPreferencesStore` (frontend) para último lanzador e historial. `TerminalWindow` orquesta y pasa inputs a componentes hijos presentacionales, que emiten los outputs declarados en el catálogo de `components.md`: `start`/`historySelect`/`close` (`LauncherMenu`), `select` (`GateChipGroup`), `open` (`ReviewArtifactButton`), `respond`/`insertToXterm`/`moreRequested` (`QuickCommandBar`), y `minimizeRequested`/`toggleMaximizeRequested`/`togglePipRequested`/`closeRequested`/`menuRequested` (`AgentTerminalHeader`); `AgentTerminalHeader` eleva a `TerminalWindow` los eventos `startRequested`/`gateSelected`/`reviewRequested` según `interaction-spec.md`. Los servicios Angular se limitan a HTTP/SSE y persistencia.

### Consecuencias

- Positivo: propiedad clara y sin estado mutable compartido entre componentes; los hijos presentacionales son fáciles de probar con inputs/outputs; el flujo de eventos coincide con la especificación de interacción.
- Negativo: `TerminalWindow` concentra la orquestación y sus pruebas de integración serán las más extensas.
- Neutral: una futura necesidad de compartir estado entre vistas exigiría revisar esta decisión.

### Alternativas rechazadas

- **`TerminalStateService` con signals inyectado por todos los hijos**: simplifica el acceso, pero difumina la propiedad y acopla cada componente presentacional a un servicio global.
- **Estado repartido en servicios y estado local sin contenedor coordinador**: produce múltiples fuentes de verdad para selección de Gate, sesión y alertas.
- **Backend dueño de todo el estado, incluidas preferencias**: añade persistencia innecesaria en SQLite/JSON y rompe la expectativa de `localStorage` del requisito.

## ADR-005: Persistencia de preferencias en `localStorage` mediante adaptador namespaced

**Estado:** Propuesta

### Contexto

FR6 exige guardar último lanzador e historial limitado de comandos sin persistir salida ni archivos, y degradar si `localStorage` no está disponible o el historial está corrupto. La app Angular ya usa `localStorage` para borradores y espacio activo, y los modelos puros se prueban sin navegador.

### Decisión

Crear `TerminalPreferencesStore` como servicio Angular hoja que encapsula el acceso a `localStorage` con clave namespaced por proyecto/space, límite de 20 comandos, más reciente primero, tolerancia a JSON corrupto/cuota y funciones puras testeables sin navegador. `TerminalWindow` es el único dependiente directo que lee y escribe `TerminalPreferencesStore`, y pasa `lastLauncher` e `history` como entradas (`input()`) a `LauncherMenu`; ningún otro componente accede directamente a `localStorage`.

**Nota de sustitución (Q6):** `TerminalWindow` como único consumidor directo de `TerminalPreferencesStore` —entregando `lastLauncher` e `history` a `LauncherMenu` vía `input()`— sustituye la redacción literal de Q6 (que mencionaba al contenedor y al menú Iniciar como consumidores), por coherencia con el patrón contenedor-presentacional fijado en Q5/ADR-004.

**Ratificación de la persona (gate, 2026-12-30):** la persona aprobó expresamente en el gate que `TerminalWindow` sea el único consumidor directo de `TerminalPreferencesStore` (entregando `lastLauncher` e `history` a `LauncherMenu` vía `input()`), en sustitución de que ambos consuman directamente el store (redacción literal de Q6), por coherencia con Q5/ADR-004.

### Consecuencias

- Positivo: aislamiento por proyecto/space, degradación centralizada y pruebas puras sin Angular; se evita persistir accidentalmente salida o archivos.
- Negativo: una capa adicional sobre la API del navegador; hay que definir y documentar la convención de claves.
- Neutral: si en el futuro se comparte estado entre navegadores, se podría sustituir el adaptador por backend sin tocar los componentes.

### Alternativas rechazadas

- **Acceso directo a `localStorage` desde varios componentes**: duplica parsing/validación y dificulta la prueba de degradación.
- **Persistir preferencias en el backend**: contradice el enfoque local de `localStorage` y añade estado innecesario a `data/viewer.db`.

## ADR-006: Base E2E Playwright aislada del runtime y del CI actual

**Estado:** Propuesta

### Contexto

FR8 exige añadir `@playwright/test` como devDependency y una base E2E local del flujo crítico, sin modificar el workflow de CI actual ni introducir servicios externos o navegadores no disponibles.

### Decisión

Crear `TerminalE2ETestBase` como suite Playwright aislada del bundle de la aplicación y fuera del catálogo de componentes de runtime, con configuración local y datos de prueba propios, ejecutable en Chrome/Edge del entorno local. No se añade al workflow de CI en esta primera versión; su trazabilidad con FR8/US8.1 se conserva en la sección de entregables de pruebas no-runtime de `components.md` y en `traceability.json`.

### Consecuencias

- Positivo: el flujo crítico se verifica en un navegador real sin afectar los gates actuales de CI; los fallos indican la causa local (navegador/servidor).
- Negativo: la suite no se ejecuta automáticamente en cada PR hasta que el equipo decida incorporarla.
- Neutral: la suite depende de que el servidor local y el navegador estén disponibles al ejecutarla.

### Alternativas rechazadas

- **Integrar Playwright en CI ahora**: excede el alcance aprobado y puede romper el pipeline actual por disponibilidad de navegador.
- **No añadir base E2E y cubrir solo con unitarias/BDD**: incumple FR8 y deja sin verificación el flujo en navegador real.
