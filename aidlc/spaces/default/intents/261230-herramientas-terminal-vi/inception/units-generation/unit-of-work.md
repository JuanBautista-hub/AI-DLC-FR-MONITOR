# Unidades de trabajo — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes y enfoque

- **Diseño de componentes**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (21 componentes runtime y el entregable no-runtime `TerminalE2ETestBase`).
- **Decisiones de arquitectura**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/decisions.md` (ADR-001 a ADR-006).
- **Requisitos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR6).
- **Historias**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1–US8.1).
- **Mockups e interacción**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/mockups.md` y `interaction-spec.md`.
- **Prácticas del equipo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md` y `aidlc/spaces/default/memory/team.md`.

La descomposición sigue la estrategia aprobada de **slices verticales por capacidad** con granularidad **coarse-medium** de 4 unidades, un **DAG estricto** y despliegue **local monolítico**. El plan de descomposición fue confirmado y aprobado antes de generar estos artefactos. La primera unidad del DAG es el walking skeleton de extremo a extremo; el resto de capacidades se agrupan por superficie funcional. Esta etapa describe la topología de dependencias; no fija una secuencia económica de entrega ni una ruta crítica (eso corresponde a Delivery Planning).

## Resumen de unidades

| Unit ID | Directory | Kind | Complejidad | Modelo de despliegue | Depende de | Historias |
|---|---|---|---|---|---|---|
| U1 | `u1-terminal-skeleton` | `service` | L | shared (aplicación local monolítica) | — | US1.1, US1.2, US2.1, US6.1, US6.2 |
| U2 | `u2-header-context` | `ui` | M | shared (aplicación local monolítica) | `u1-terminal-skeleton` | US3.1, US3.2, US3.3, US4.1, US4.2 |
| U3 | `u3-window-tools` | `ui` | L | shared (aplicación local monolítica) | `u2-header-context` | US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5 |
| U4 | `u4-e2e-playwright` | `library` | S | standalone (suite local, no desplegada) | `u1-terminal-skeleton`, `u2-header-context` | US8.1 |

**Total:** 4 unidades; 3 runtime (`U1`–`U3`) y 1 entregable de pruebas no-runtime (`U4`).

---

## U1 — `u1-terminal-skeleton` (`service`, L)

**Descripción y límites**

Unidad fundacional y walking skeleton de extremo a extremo. Concentra el backend de terminal y la base del contenedor Angular necesaria para iniciar una sesión con un lanzador permitido y verla en `xterm`, incluyendo la persistencia del último lanzador y el historial de comandos. No incluye todavía el header enriquecido con CPU/RAM y Gates, la barra de comandos rápidos, el aviso accesible, la búsqueda, los menús de ventana/Más comandos, la confirmación de cierre/detención ni PiP.

**Componentes que posee y construye**

- Backend: `TerminalLauncherPolicy`, `TerminalSession`, `TerminalHttpApi`, `TerminalContextProvider`, `SystemMetricsProvider`.
- Frontend base: `TerminalApiClient`, `TerminalPreferencesStore`, `TerminalFeedback`, `LauncherMenu`, `TerminalXtermArea` (base de xterm/estados), `AgentTerminalHeader` (base con inicio/título) y `TerminalWindow` (contenedor base y orquestación del slice).

**Responsabilidades**

- Aplicar la allowlist de lanzadores en `TerminalHttpApi` y de nuevo en `TerminalSession`, rechazando lanzadores no permitidos con `400` RFC 9457 (`application/problem+json`) sin abrir ni modificar la sesión PTY.
- Mantener la sesión PTY única, el buffer, el ciclo de salida/estado y la publicación de eventos SSE `agent`; componer en `GET /api/agent` el estado extendido con CPU/RAM y contexto/Gates para que las unidades posteriores lo consuman.
- Implementar la UI mínima del walking skeleton: abrir `LauncherMenu` desde `[> Iniciar]`, iniciar sesión con un lanzador permitido, mostrar la sesión en `TerminalXtermArea`, presentar errores en `TerminalFeedback` y registrar último lanzador/historial en `TerminalPreferencesStore` (límite 20, más reciente primero, degradación ante `localStorage` no disponible o corrupto).
- Servir de base para que `U2` y `U3` extiendan `TerminalWindow`, `AgentTerminalHeader`, `TerminalXtermArea`, `TerminalFeedback` y `LauncherMenu` sin rehacer el contrato de sesión/estado.

**Notas de implementación y restricciones**

- Backend en `server/routes/terminal-routes.ts`, `server/services/agent.ts` y los módulos de política/contexto/métricas que se creen bajo `server/services/`; reutilizar `server/lib/http.ts` para RFC 9457 y el store SSE/watcher existentes. No crear endpoints ni polling separados para métricas/contexto.
- UI Angular standalone + signals en `src/app/terminal/` (evolucionando `terminal-view/agent-terminal.component.ts` y modelos/servicios asociados); `TerminalPreferencesStore` como servicio hoja namespaced por proyecto/space.
- Verificación del walking skeleton: ejecutar en local con `npm start`, abrir `/app/terminal`, iniciar con un lanzador permitido y comprobar que la sesión real aparece en `xterm`; añadir BDD, unitarias Angular y de servidor y mantener el piso de 80 % de cobertura de líneas, ESLint y Prettier.
- El contrato `GET/POST /api/agent*` y los eventos SSE `agent`/`change` son la frontera de integración con `U2` y `U3`; no exponer secretos ni persistir salida/archivos en `localStorage`.

**Repos/carpetas probables**

No hay repositorios separados registrados; un solo repositorio local. Carpetas probables: `server/routes/`, `server/services/`, `server/lib/`, `src/app/terminal/terminal-view/`, `src/app/terminal/terminal-view/acceptance/`, `features/`.

**Historias asignadas**

US1.1, US1.2, US2.1, US6.1, US6.2.

---

## U2 — `u2-header-context` (`ui`, M)

**Descripción y límites**

Unidad de UI del header enriquecido y del aviso de espera. Consume el estado extendido ya expuesto por `U1` y añade los componentes presentacionales de CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, barra de comandos rápidos y barra de aviso accesible. No construye la búsqueda, los menús de ventana/Más comandos, las acciones de xterm ni la base E2E.

**Componentes que posee y construye**

- Nuevos: `SystemStatusChip`, `GateChipGroup`, `ReviewArtifactButton`, `QuickCommandBar` (botones de respuesta y base para `[...]`), `WaitingNoticeBar`.
- Extensiones: `AgentTerminalHeader` (compone y eleva los eventos del header enriquecido) y `TerminalWindow` (estado `TerminalUiState`, inputs/outputs, alertas y flujos de Gate/artefacto/respuesta).
- Consume de U1, sin poseerlo, `TerminalFeedback` para las ramas de error de carga de estado/métricas y confirmaciones breves.

**Responsabilidades**

- Renderizar el chip CPU/RAM con estados de carga, parcial y no disponible; mostrar el contexto AI-DLC (intent, fase, etapa) y un chip por Gate pendiente con selección única accesible.
- Implementar `[Revisar artefacto]` con sus estados deshabilitados/tooltip y abrir el artefacto del Gate seleccionado a través de la integración existente del visor (`SelectedDocumentService`/Router hacia `/api/file`).
- Renderizar la barra de aviso `aria-live="polite"` debajo de la barra de comandos rápidos y encima de la búsqueda, con los textos exactos y el modo manual/error de `interaction-spec.md`.
- Implementar la barra de comandos rápidos (`Approve`, `Looks correct`, `Continue`, `Request Changes`) separada del aviso, incluyendo el foco y los estados deshabilitados sin sesión.
- Conectar `TerminalWindow` con los eventos `searchStateChange`/`retry`/`reviewRequested`/`selectedGate` y los estados existentes de `U1`, manteniendo la sesión PTY operativa ante errores.

**Notas de implementación y restricciones**

- Debe reutilizar el contrato de estado extendido de `U1` (`GET /api/agent` + re-consulta tras SSE `agent`/`change`); no duplicar lectura de `aidlc-state.md` ni lógica de allowlist en la UI.
- Componentes hijos presentacionales con `input()`/`output()` y sin inyección de servicios de negocio; `TerminalWindow` conserva la propiedad del estado visual.
- Cumplir `interaction-spec.md` en copy exacto, ARIA, foco y WCAG 2.1 AA; añadir unitarias Angular/BDD y mantener cobertura, lint y formato.

**Repos/carpetas probables**

Un solo repositorio local. Carpetas probables: `src/app/terminal/terminal-view/` (nuevos componentes y extensiones de `agent-terminal.component.ts`), `src/app/terminal/terminal-view/acceptance/`, `features/`.

**Historias asignadas**

US3.1, US3.2, US3.3, US4.1, US4.2.

---

## U3 — `u3-window-tools` (`ui`, L)

**Descripción y límites**

Unidad de herramientas de terminal y estructura completa de la ventana. Añade búsqueda en la salida de `xterm`, rutas de proyecto clicables, exportación/copia/limpieza, menú de ventana `[⋮]`, menú Más comandos `[...]`, cierre/detención con confirmación, controles de ventana y degradación de Picture-in-Picture. No incluye la base E2E ni cambia el contrato backend de sesión.

**Componentes que posee y construye**

- Nuevos: `TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog` (reutilización/ampliación de `ConfirmationDialogComponent`).
- Extensiones: `TerminalWindow` (orquestación de búsqueda, apertura de rutas, acciones de `WindowMenu`, `stop`/`closeRequested`, PiP, estado de ventana/menús), `TerminalXtermArea` (búsqueda/resaltado/`searchStateChange`, `pathOpen`, exportar/copiar/limpiar, `actionResult`, `projectRoot`), `AgentTerminalHeader` (controles de ventana y `[⋮]`) y `QuickCommandBar` (botón `[...]` y `moreRequested`).

**Responsabilidades**

- Implementar la barra de búsqueda con navegación siguiente/anterior, contador `1 de N`/`0 resultados`, `errorMessage`, foco y `Escape`, alimentada por `searchStateChange` de `TerminalXtermArea`.
- Convertir rutas del proyecto en enlaces clicables confinados al proyecto, mostrar los avisos de ruta fuera del proyecto/inexistente y mantener la sesión PTY operativa.
- Ejecutar Exportar buffer (`.txt`), Copiar selección y Limpiar terminal (vista visible y scrollback), con `actionResult` traducido a confirmación/alerta en `TerminalFeedback`.
- Implementar `WindowMenu` (`[⋮]`) y `MoreCommandsMenu` (`[...]`) como menús separados, con `role="menu"`, teclado, retorno de foco y un solo menú abierto a la vez.
- Implementar `ConfirmationDialog` y los flujos `stop` (detener manteniendo la ventana abierta en vacío) y `closeRequested` (con sesión abre confirmación; sin sesión oculta y enfoca `agent-terminal-toggle`), además de minimizar/maximizar/restaurar y PiP con degradación explícita.
- Mantener `TerminalUiState` con los flags de apertura/cierre de ventana, menús, diálogo, búsqueda e historial, y asegurar la accesibilidad de los controles de ventana.

**Notas de implementación y restricciones**

- Reutilizar `@xterm/xterm` y addons; la búsqueda y limpieza se ejecutan sobre la instancia de `xterm` sin detener el PTY. La validación final de rutas queda en el backend (`/api/file` confinado) y la apertura en el visor existente.
- `ConfirmationDialogComponent` existente en `src/app/shared/confirmation-dialog/` se amplía con `cancelLabel`/`errorMessage`; no crear un diálogo paralelo.
- Respetar `interaction-spec.md` en ARIA, foco, textos exactos, degradación de PiP y copy de errores; añadir BDD/unitarias y mantener cobertura, lint y formato.

**Repos/carpetas probables**

Un solo repositorio local. Carpetas probables: `src/app/terminal/terminal-view/` (herramientas y extensiones), `src/app/shared/confirmation-dialog/`, `src/app/terminal/terminal-view/acceptance/`, `features/`.

**Historias asignadas**

US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5.

---

## U4 — `u4-e2e-playwright` (`library`, S)

**Descripción y límites**

Unidad de pruebas de extremo a extremo local, aislada del bundle de la aplicación y del workflow de CI actual. Entrega `TerminalE2ETestBase` como suite Playwright no-runtime que recorre el flujo crítico de `/app/terminal` en un navegador local. No modifica el comportamiento runtime ni los gates de CI.

**Componentes/entregables que posee**

- `TerminalE2ETestBase`: configuración de Playwright, pruebas del flujo crítico y datos/helpers locales.
- Alta de `@playwright/test` como `devDependency` en `package.json` (sin tocar `.github/workflows/ci.yml`).

**Responsabilidades**

- Configurar Playwright para ejecución local con Chrome/Edge del entorno y servidor local del visor; documentar prerequisitos y causa clara de fallo si faltan navegador o servidor.
- Cubrir el flujo crítico: abrir `/app/terminal` → iniciar con lanzador permitido → ver sesión en terminal → ver aviso de espera/Gate → responder o revisar artefacto.
- Mantener la suite separada del bundle y de CI; no persistir datos sensibles ni introducir servicios externos.

**Notas de implementación y restricciones**

- Carpetas probables: `e2e/` o `tests/e2e/` y `playwright.config.ts` en la raíz; añadir script local de ejecución si se necesita, sin cambiar el workflow de CI.
- La suite depende funcionalmente de las pantallas y flujos de `U1`/`U2`; puede construirse en paralelo con `U3` porque no necesita las herramientas de búsqueda/menús para el flujo crítico.
- No se ejecuta en GitHub Actions en esta primera versión; el workflow actual conserva sus gates (`npm run lint`, `format:check:all`, BDD, unitarias/cobertura Angular y servidor, builds).

**Repos/carpetas probables**

Un solo repositorio local. Archivos/carpetas probables: `playwright.config.ts`, `e2e/` o `tests/e2e/`, `package.json`, `package-lock.json`.

**Historias asignadas**

US8.1.

---

## Trazabilidad y cobertura

La asignación completa historia → unidad está en `unit-of-work-story-map.md`; la tabla máquina-legible está en `traceability.json`. Las 19 historias (`US1.1`–`US8.1`) tienen unidad responsable y cada unidad tiene al menos una historia asignada.
