# Plan de Bolts — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1–US8.1, ACx.y.z)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/mockups.md` e `interaction-spec.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-dependency.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/delivery-planning-questions.md` (respuestas Q1–Q6 = A y confirmación del resumen)

## Términos de este plan

- **Bolt**: una pasada de construcción sobre una o varias Units de trabajo (piezas implementables del plan) que termina en algo que se ejecuta y se verifica. Cada Bolt de este plan agrupa exactamente una Unit y termina con su checkpoint de verificación.
- **Unit de trabajo**: una pieza implementable e independiente definida en Units Generation (`u1-terminal-skeleton`, `u2-header-context`, `u3-window-tools`, `u4-e2e-playwright`).
- **Walking skeleton**: el primer slice integrado mínimo de extremo a extremo (UI → ruta HTTP → dominio/PTY → disco/estado) que demuestra que las piezas reales encajan antes de completar el resto.
- **Mob**: el grupo que construye un Bolt; en este proyecto es una sola persona full-stack apoyada en el agente de desarrollo (ver `team-allocation.md`).
- **WSJF** (Weighted Shortest Job First): puntuación = (valor + urgencia temporal + reducción de riesgo) ÷ tamaño del trabajo; mayor puntuación se hace antes. Ver `risk-and-sequencing-rationale.md`.
- **Definición de Done (DoD)**: lo que tiene que ser cierto para considerar terminado el Bolt.
- **Hipótesis de confianza**: qué comportamiento observable demuestra (o refuta) que el Bolt está bien construido.

## Decisiones de secuenciación (respuestas confirmadas)

- Q1 = A: walking-skeleton-first; después, orden equilibrado entre valor y reducción de riesgo.
- Q2 = A: WSJF ligero documentado (valor 40 %, reducción de riesgo 40 %, urgencia temporal 20 %) para ordenar los Bolts posteriores al walking skeleton.
- Q3 = A: un Bolt por Unit (4 Bolts).
- Q4 = A: Bolts en serie, uno después de otro; el paralelismo U3/U4 del DAG queda como oportunidad futura si hubiera más de un ejecutor.
- Q5 = A: ninguna dependencia externa bloqueante.
- Q6 = A: la mayor preocupación es la integración del walking skeleton PTY ↔ xterm ↔ API/SSE y el contrato interactivo de xterm/sesión; U1 debe demostrarlo primero con una ejecución real.

## Secuencia de Bolts

| Bolt | Slug | Unit(s) | ¿Walking skeleton? | Depende de | Historias | Estado de construcción |
|---|---|---|---|---|---|---|
| Bolt 1 | `b1-terminal-skeleton` | U1 `u1-terminal-skeleton` | Sí | — | US1.1, US1.2, US2.1, US6.1, US6.2 | serial, unit-major, checkpoint habilitado |
| Bolt 2 | `b2-header-context` | U2 `u2-header-context` | No | Bolt 1 | US3.1, US3.2, US3.3, US4.1, US4.2 (y parte de US7.1) | serial, unit-major, checkpoint habilitado |
| Bolt 3 | `b3-e2e-playwright` | U4 `u4-e2e-playwright` | No | Bolts 1 y 2 | US8.1 | serial, unit-major, checkpoint habilitado |
| Bolt 4 | `b4-window-tools` | U3 `u3-window-tools` | No | Bolt 2 | US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5 | serial, unit-major, checkpoint habilitado |

Nota de orden: el DAG (`unit-of-work-dependency.md`) fija U1 → U2 → U3 y U1/U2 → U4. U2 es la única Unit habilitada tras U1; después de U2, U3 y U4 están ambas habilitadas y el WSJF ligero coloca U4 (Bolt 3, `b3-e2e-playwright`) antes de U3 (Bolt 4, `b4-window-tools`). El orden elegido es un orden topológico válido del DAG; el detalle del cálculo está en `risk-and-sequencing-rationale.md`. El motor de construcción consume el DAG y la iteración grabada (`unit-major`, `serial`), no este archivo.

## Bolt 1 — `b1-terminal-skeleton` (U1 `u1-terminal-skeleton`) — walking skeleton

- **Units incluidas**: U1 `u1-terminal-skeleton` (`service`, complejidad L). Componentes: backend `TerminalLauncherPolicy`, `TerminalSession`, `TerminalHttpApi`, `TerminalContextProvider`, `SystemMetricsProvider`; base UI `TerminalApiClient`, `TerminalPreferencesStore`, `TerminalFeedback`, `LauncherMenu`, `TerminalXtermArea` (base), `AgentTerminalHeader` (base inicio/título), `TerminalWindow` (contenedor base).
- **Marca de walking skeleton**: sí. Es la primera Unit resuelta del DAG y demuestra el slice mínimo integrado de extremo a extremo.
- **Prerrequisitos explícitos**: ninguno de código anterior; el servidor local debe arrancar con `npm start` (Node >= 18, `node-pty` disponible) y el puerto `127.0.0.1:5600` (configurable con `PORT`) debe estar libre.
- **Definición de Done**:
  - `POST /api/agent/start` acepta solo `opencode`, `claude`, `kiro-cli` y comando vacío; cualquier otro valor devuelve `400` RFC 9457 (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`) sin abrir ni modificar la sesión PTY (FR1.1–FR1.3).
  - Sesión PTY única operativa con `start`/`input`/`resize`/`stop`, buffer y eventos SSE `agent`; `GET /api/agent` compone el estado extendido (`sesión + CPU/RAM + contexto AI-DLC/Gates`) en el mismo ciclo, sin endpoint ni polling separado (FR3.1, FR3.3).
  - UI base: `[> Iniciar]` abre `LauncherMenu` (último lanzador e historial), iniciar un lanzador permitido abre el PTY y la sesión se ve en `TerminalXtermArea`, `TerminalFeedback` muestra el error de lanzador rechazado con acción `Elegir lanzador`, y `TerminalPreferencesStore` guarda el último lanzador y el historial reciente (límite 20, más reciente primero, degradación sin `localStorage` o historial corrupto) (FR2.1–FR2.4, FR6.1–FR6.4).
  - Pruebas BDD, unitarias Angular y unitarias de servidor añadidas; piso del 80 % de líneas en app Angular y servidor; `npm run lint`, `npm run format:check:all` y builds (`build:app`, `build:css`, `build:server`) en verde (NFR1, `team-practices.md`).
  - El comando de verificación de construcción aprobado para este intent pasa sobre el resultado de U1.
- **Hipótesis de confianza**: "La integración real UI → `/api/agent/start` → allowlist → PTY → xterm/SSE funciona de extremo a extremo con proceso real y el contrato de estado extendido es suficiente para las Units posteriores." Demuestra los supuestos de `requirements.md` sobre contrato de eventos/PTY estable y módulo `os`/`localStorage` disponibles, y valida el mayor riesgo señalado en Q6 antes de construir nada encima.
- **Demo esperado**: con `npm start`, abrir `/app/terminal`, pulsar `[> Iniciar]`, elegir `opencode`: la sesión real aparece en xterm y el último lanzador queda recordado; intentar un lanzador no permitido devuelve el error claro de allowlist con `Elegir lanzador`; se ejecuta el comando de verificación aprobado y se aprueba el checkpoint de skeleton.

## Bolt 2 — `b2-header-context` (U2 `u2-header-context`)

- **Units incluidas**: U2 `u2-header-context` (`ui`, complejidad M). Componentes: `SystemStatusChip`, `GateChipGroup`, `ReviewArtifactButton`, `QuickCommandBar` (base), `WaitingNoticeBar`; extensiones de `AgentTerminalHeader` y `TerminalWindow`; consume `TerminalFeedback` de U1.
- **Marca de walking skeleton**: no.
- **Prerrequisitos explícitos**: Bolt 1 (contrato C1/C3 de U1 y el flujo de sesión).
- **Definición de Done**:
  - Header enriquecido en dos filas con chip CPU/RAM (`CPU {n}%  RAM {n}%`, estados de carga `Conectando...`, parcial `n/d` y error total `CPU/RAM: No disponible`) sin romper la ventana (FR3.1, FR3.2).
  - Contexto AI-DLC (intent, fase, etapa) y un chip por Gate pendiente con selección única por clic/`Enter`/`Espacio`, `aria-pressed="true"`, indicador visual distinto del color, selección por defecto del primero de izquierda a derecha y persistencia al mover el foco (FR3.3, FR3.4).
  - `[Revisar artefacto]` abre el artefacto del Gate seleccionado y permanece deshabilitado con tooltip cuando no hay Gate, no hay artefacto o no hay sesión (FR3.5).
  - Aviso `aria-live="polite"` debajo de la barra de comandos rápidos y encima de la búsqueda, con textos exactos de `interaction-spec.md`, modo manual "Gate no detectado" y error de lectura (`FR4.1`–`FR4.3`).
  - Barra de comandos rápidos separada del aviso: `Approve`, `Looks correct` y `Continue` envían de inmediato; `Request Changes` inserta `Request Changes: ` en la línea de entrada de xterm sin enviarlo y mueve el foco; deshabilitados sin sesión (FR4.4, FR2.4).
  - Pruebas BDD/unitarias y accesibilidad WCAG 2.1 AA según `interaction-spec.md`; cobertura, lint, formato y builds en verde.
  - El comando de verificación de construcción aprobado pasa sobre el resultado de U2.
- **Hipótesis de confianza**: "El operador ve el estado de la máquina y del trabajo AI-DLC, detecta Gates pendientes, abre su artefacto y responde sin aprobar a ciegas desde la ventana, con teclado y lector de pantalla." Valida el contrato C4 de U2 y la accesibilidad real de los flujos Must Have.
- **Demo esperado**: con sesión activa y al menos un Gate pendiente en `aidlc-state.md`, el header muestra CPU/RAM, intent/fase/etapa y chips de Gate; seleccionar el segundo chip y pulsar `[Revisar artefacto]` abre ese artefacto; el aviso anuncia la espera; `Approve` envía de inmediato y `Request Changes` inserta el prefijo en xterm; se ejecuta el comando de verificación aprobado y se aprueba el checkpoint.

## Bolt 3 — `b3-e2e-playwright` (U4 `u4-e2e-playwright`)

- **Units incluidas**: U4 `u4-e2e-playwright` (`library`, complejidad S, entregable de pruebas no-runtime). Componente/entregable: `TerminalE2ETestBase`; alta de `@playwright/test` como `devDependency` en `package.json` (sin tocar `.github/workflows/ci.yml`).
- **Marca de walking skeleton**: no.
- **Prerrequisitos explícitos**: Bolts 1 y 2 (la app real servida en `/app/terminal` con flujo de inicio de sesión, xterm, aviso/Gate, respuesta rápida y revisión de artefacto).
- **Definición de Done**:
  - `@playwright/test` declarado como `devDependency` y `playwright.config.ts` que usa Chrome/Edge local y el servidor local del visor; script local de ejecución si hace falta.
  - Prueba E2E del flujo crítico: abrir `/app/terminal` → iniciar con lanzador permitido → sesión visible en la terminal → aviso de espera/Gate → responder o revisar el artefacto (FR8.1, FR8.2).
  - Ejecutable en local con `npx playwright test`; si faltan navegador o servidor, el fallo indica claramente la causa (FR8.3, AC8.1.2).
  - El workflow de CI actual permanece intacto (Playwright no se ejecuta en CI en esta primera versión) y los selectores/nombres accesibles siguen el contrato C6 de `contract-summary.md` (FR8.3, AC8.1.3).
  - Los gates existentes (BDD, unitarias, coberturas, lint, formato, builds) siguen en verde.
- **Hipótesis de confianza**: "El flujo crítico de U1/U2 funciona de extremo a extremo en un navegador real y la base E2E queda como cuarto nivel permanente de pruebas que protege U3 y cambios futuros antes de ampliar la ventana." Valida que Playwright corre en la máquina local con Chrome/Edge.
- **Demo esperado**: con el servidor local levantado, `npx playwright test` recorre el flujo crítico y pasa; al faltar servidor o navegador, el error explica la causa; `git diff .github/workflows/ci.yml` no muestra cambios; se ejecuta el comando de verificación aprobado y se aprueba el checkpoint.

## Bolt 4 — `b4-window-tools` (U3 `u3-window-tools`)

- **Units incluidas**: U3 `u3-window-tools` (`ui`, complejidad L). Componentes: `TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog` (reutiliza/amplía `ConfirmationDialogComponent`); extensiones de `TerminalWindow`, `TerminalXtermArea`, `AgentTerminalHeader` y `QuickCommandBar`.
- **Marca de walking skeleton**: no.
- **Prerrequisitos explícitos**: Bolt 2 (header enriquecido, `QuickCommandBar` base y `TerminalWindow` ampliado).
- **Definición de Done**:
  - Búsqueda en xterm con `Ctrl+F` o Menú de ventana → Buscar en la terminal, siguiente/anterior, resaltado, contador `1 de N`/`0 resultados`, error de inicialización sin romper la sesión, `Escape` cierra y devuelve foco a xterm (FR5.1).
  - Rutas de archivo del proyecto enlazadas y confinadas al proyecto; rutas fuera del proyecto o inexistentes muestran el aviso claro sin romper la sesión (FR5.2).
  - Exportar buffer como `.txt` solo desde el menú de ventana; Copiar selección y Limpiar terminal (vista visible y scrollback) manteniendo el PTY activo; confirmaciones/alertas accesibles (FR5.3, FR7.2).
  - Menú de ventana `[⋮]` (`aria-label="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded`) y menú Más comandos `[...]` (`aria-label="Más comandos"`) separados, con solo un menú abierto a la vez y retorno de foco con `Escape`; `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park` (FR7.2, FR7.3).
  - `ConfirmationDialog` para detener sesión y para cerrar con sesión activa; `Escape`/Cancelar mantiene la sesión; error de detención con reintento; controles `[-][#][PiP][x]` con etiquetas dinámicas y PiP deshabilitado con tooltip cuando no está disponible (FR7.1, FR7.4, FR7.5).
  - Pruebas BDD/unitarias y accesibilidad WCAG 2.1 AA; cobertura, lint, formato y builds en verde; la suite E2E del Bolt 3 sigue en verde.
  - El comando de verificación de construcción aprobado pasa sobre el resultado de U3.
- **Hipótesis de confianza**: "El operador puede trabajar sesiones largas en la ventana (buscar, abrir rutas del proyecto, exportar/copiar/limpiar, detener/cerrar con confirmación y usar los controles de ventana) y la estructura completa de la ventana cumple `interaction-spec.md` y WCAG 2.1 AA sin regresiones en el flujo E2E." Valida la extensión aditiva C5 sobre U1/U2 y la degradación de APIs del navegador.
- **Demo esperado**: en una sesión activa, buscar un término y navegar coincidencias; pulsar una ruta del proyecto y abrirla en el visor; exportar el buffer como `.txt` desde el menú de ventana; detener la sesión con confirmación; `[PiP]` deshabilitado con tooltip si el navegador no lo soporta; `npx playwright test` sigue verde; se ejecuta el comando de verificación aprobado y se aprueba el checkpoint.

## Flujo de Bolts

```mermaid
flowchart LR
    B1["Bolt 1: U1 u1-terminal-skeleton (walking skeleton)"] --> B2["Bolt 2: U2 u2-header-context"]
    B2 --> B3["Bolt 3: U4 u4-e2e-playwright"]
    B2 --> B4["Bolt 4: U3 u3-window-tools"]
    B3 -. "protege con E2E" .-> B4
```

<!-- Respaldo textual: Bolt 1 (U1, walking skeleton) va primero; Bolt 2 (U2) depende de Bolt 1 y es la única Unit habilitada tras él; tras Bolt 2, el WSJF ligero ordena Bolt 3 (U4, base E2E) antes que Bolt 4 (U3, herramientas de ventana); Bolt 4 es la última pasada y la suite E2E de Bolt 3 lo protege. -->

## Alcance cubierto por los Bolts

- 19/19 historias de `user-stories` asignadas a un Bolt: Bolt 1 → US1.1, US1.2, US2.1, US6.1, US6.2; Bolt 2 → US3.1, US3.2, US3.3, US4.1, US4.2 (y parte de US7.1 en el header); Bolt 3 → US8.1; Bolt 4 → US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5.
- Ningún elemento del alcance aprobado queda diferido fuera del plan. La prioridad Must Have/Should Have de `stories.md` se conserva: US7.1–US7.5 se tratan como Must Have dentro del Bolt 4, junto con las Should Have US5.*; US8.1 es la única Should Have del Bolt 3.
- La frontera MVP del alcance `feature` incluye las cuatro Units; no se introduce trabajo fuera de `scope-document.md` (sin multi-sesión PTY, sin migración de `public/`, sin despliegue ni CI nuevos).
