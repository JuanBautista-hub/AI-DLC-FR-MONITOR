# Domain Design — Preguntas de diseño

## Q1. [Arquitectura] ¿Cómo dividimos la UI de la ventana del agente en componentes?

`AgentTerminalComponent` tiene ~882 líneas y `design-system-mapping.md` propone varios componentes hijos (header, chip CPU/RAM, chips de Gate con revisar artefacto, barra de comandos, aviso, búsqueda, menú Iniciar/historial, menú de ventana/Más comandos, alertas y área xterm). Necesitamos fijar el límite de componentes antes de construir.

- A. Extraer componentes Angular standalone hijos con responsabilidades del mapeo (header, chip CPU/RAM, chips de Gate + revisar artefacto, barra de comandos rápidos, barra de aviso, búsqueda, menú Iniciar/historial, menú de ventana, Más comandos, alertas/feedback y área xterm) coordinados por `AgentTerminalComponent` como contenedor; reutilizar `ConfirmationDialogComponent`.
- B. Mantener toda la UI nueva dentro de `AgentTerminalComponent`, sin crear componentes hijos.
- C. Sacar toda la lógica a un servicio Angular y dejar un componente de UI mínimo sin componentes presentacionales separados.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Extraer componentes Angular standalone hijos con responsabilidades del mapeo coordinados por `AgentTerminalComponent` como contenedor; reutilizar `ConfirmationDialogComponent`).

## Q2. [Arquitectura] ¿Dónde ubicamos la validación de la allowlist y el inicio de la sesión PTY en el backend?

`server/routes/terminal-routes.ts` valida origen/token y delega en `server/services/agent.ts`, que hoy acepta cualquier `command`. Hay que aplicar la allowlist de `opencode`, `claude`, `kiro-cli` y cadena vacía con rechazo RFC 9457.

- A. Crear un módulo/servicio de política de lanzadores permitidos (por ejemplo `terminal-launcher-policy`) y aplicar la validación en la ruta y también en `agent.start` como defensa en profundidad, reutilizando `sendProblem`/`sendFailure`.
- B. Aplicar la allowlist solo en `terminal-routes.ts` antes de llamar a `agent.ts`.
- C. Aplicar la allowlist solo dentro de `agent.ts`, sin cambiarla en la ruta.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Crear un módulo/servicio de política de lanzadores permitidos y aplicar la validación en la ruta y también en `agent.start` como defensa en profundidad, reutilizando `sendProblem`/`sendFailure`).

## Q3. [Arquitectura] ¿De dónde obtiene la UI el estado CPU/RAM, contexto AI-DLC y Gates pendientes?

`requirements.md` exige CPU/RAM en el mismo ciclo de estado de `GET /api/agent`, sin endpoint ni polling separados. El contexto AI-DLC, los Gates y su artefacto asociado se leen hoy en el backend desde `aidlc-state.md` y el árbol de artefactos.

- A. Extender el contrato de estado del backend (`GET /api/agent` y evento SSE `agent`) para incluir CPU/RAM con el módulo `os` y una vista de contexto AI-DLC/Gates pendientes con artefacto asociado, reutilizando los servicios de lectura AI-DLC y confinamiento de rutas existentes; la UI consume ese único contrato en el mismo ciclo de estado.
- B. Mantener CPU/RAM en `GET /api/agent` y calcular contexto/Gates en la UI Angular consultando los endpoints existentes de overview y archivos.
- C. Crear endpoints nuevos independientes para métricas del sistema y para contexto/Gates, con ciclos de actualización separados.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Extender el contrato de estado del backend `GET /api/agent` y evento SSE `agent` para incluir CPU/RAM con el módulo `os` y una vista de contexto AI-DLC/Gates pendientes con artefacto asociado, reutilizando los servicios de lectura AI-DLC y confinamiento de rutas existentes; la UI consume ese único contrato en el mismo ciclo de estado).

## Q4. [Arquitectura] ¿Qué componente es dueño de cada tipo de estado (sesión, contexto, UI y preferencias)?

El sistema tiene sesión PTY única en backend, contexto/Gates derivados de `aidlc-state.md`, estado visual de la ventana y preferencias en `localStorage` (último lanzador e historial de hasta 20 comandos). Cada entidad debe tener un único dueño.

- A. `TerminalSession` (backend) posee sesión PTY, buffer y estado de ejecución; `TerminalContextProvider` (backend) posee la lectura de contexto AI-DLC, Gates y artefacto asociado; `TerminalWindow` (frontend contenedor) posee el estado visual y de interacción; `TerminalPreferencesStore` (frontend, servicio hoja) posee último lanzador e historial en `localStorage`.
- B. El backend posee todo el estado, incluidas preferencias e historial persistidos en `data/viewer.db`.
- C. El frontend posee todo el estado, incluida una copia de la sesión y de los Gates que actualiza por SSE.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (`TerminalSession` en backend posee sesión PTY, buffer y estado de ejecución; `TerminalContextProvider` en backend posee contexto AI-DLC, Gates y artefacto asociado; `TerminalWindow` contenedor frontend posee estado visual e interacción; `TerminalPreferencesStore` hoja frontend posee último lanzador e historial en `localStorage`).

## Q5. [Arquitectura] ¿Cómo fluyen el estado y la selección entre los componentes de UI?

`interaction-spec.md` define un contenedor y componentes hijos con entradas y salidas (`startRequested`, `gateSelected`, `reviewRequested`, etc.). Falta decidir si el estado compartido vive en el contenedor o en un servicio con signals.

- A. `AgentTerminalComponent` actúa como contenedor dueño del estado y la orquestación; los componentes hijos son presentacionales, reciben inputs y emiten outputs según `interaction-spec.md`; los servicios Angular se reservan para HTTP, SSE y persistencia.
- B. Un servicio Angular `TerminalStateService` con signals es dueño del estado y todos los componentes hijos lo inyectan y leen/escriben directamente.
- C. Estado repartido en servicios con signals para datos y en cada componente para su estado visual local, sin contenedor coordinador.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (`AgentTerminalComponent` actúa como contenedor dueño del estado y la orquestación; los componentes hijos son presentacionales, reciben inputs y emiten outputs según `interaction-spec.md`; los servicios Angular se reservan para HTTP, SSE y persistencia).

## Q6. [Arquitectura] ¿Cómo aislamos el acceso a `localStorage` para último lanzador e historial?

`requirements.md` pide guardar último lanzador e historial limitado sin salida ni archivos, y degradar si `localStorage` no está disponible o el contenido está corrupto. La UI Angular tiene componentes y modelos puros probables sin navegador.

- A. Crear un adaptador/servicio Angular hoja (por ejemplo `TerminalPreferencesStore`) con clave namespaced por proyecto/space, límite de 20 comandos, tolerancia a JSON corrupto/cuota y lógica pura testeable sin navegador; lo consumen el contenedor y el menú Iniciar.
- B. Acceder directamente a `localStorage` desde `AgentTerminalComponent` y desde `LauncherMenuComponent`.
- C. Persistir último lanzador e historial en el backend (`data/viewer.db`) en lugar de `localStorage`.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Crear un adaptador/servicio Angular hoja `TerminalPreferencesStore` con clave namespaced por proyecto/space, límite de 20 comandos, tolerancia a JSON corrupto/cuota y lógica pura testeable sin navegador; lo consumen el contenedor y el menú Iniciar).

## Consolidated Summary Confirmation

- Q1: extraer componentes Angular standalone hijos coordinados por `AgentTerminalComponent` como contenedor y reutilizar `ConfirmationDialogComponent`.
- Q2: crear un módulo/servicio de política de lanzadores permitidos y validar la allowlist en la ruta y en `agent.start` como defensa en profundidad, con RFC 9457.
- Q3: extender `GET /api/agent` y el evento SSE `agent` con CPU/RAM (`os`) y contexto AI-DLC/Gates/artefacto desde los servicios AI-DLC existentes.
- Q4: `TerminalSession` (sesión PTY/buffer), `TerminalContextProvider` (contexto/Gates), `TerminalWindow` (estado visual) y `TerminalPreferencesStore` (último lanzador e historial en `localStorage`) como dueños únicos del estado.
- Q5: `AgentTerminalComponent` como contenedor dueño del estado y la orquestación; componentes hijos presentacionales con inputs/outputs; servicios solo para HTTP/SSE/persistencia.
- Q6: adaptador/servicio Angular hoja `TerminalPreferencesStore` namespaced por proyecto/space, con límite de 20 comandos, degradación ante JSON corrupto/cuota y lógica pura testeable.

- Looks correct
- Request changes

[Answer]: Looks correct
