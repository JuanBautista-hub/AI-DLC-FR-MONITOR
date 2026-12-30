# Dependencias entre unidades — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/decisions.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`

## DAG de dependencias

Aristas directas (`A depende de B`):

- `u1-terminal-skeleton` no depende de ninguna otra unidad.
- `u2-header-context` depende de `u1-terminal-skeleton`.
- `u3-window-tools` depende de `u2-header-context`.
- `u4-e2e-playwright` depende de `u1-terminal-skeleton` y `u2-header-context`.

El DAG es acíclico y deriva del plan de descomposición aprobado antes de generar estos artefactos. Esta etapa describe solo la topología: no prescribe una secuencia económica de entrega ni una ruta crítica; Delivery Planning decidirá el recorrido y los Bolts.

## Bloque de aristas (fuente máquina-legible)

```yaml
units:
  - name: u1-terminal-skeleton
    kind: service
    depends_on: []
  - name: u2-header-context
    kind: ui
    depends_on: [u1-terminal-skeleton]
  - name: u3-window-tools
    kind: ui
    depends_on: [u2-header-context]
  - name: u4-e2e-playwright
    kind: library
    depends_on: [u1-terminal-skeleton, u2-header-context]
```

## Puntos de integración entre unidades

| Frontera | Contrato | Responsable de origen | Consumidor |
|---|---|---|---|
| U1 → U2/U3 | `GET /api/agent` con estado extendido (`sesión + CPU/RAM + contexto AI-DLC/Gates`) y re-consulta tras eventos SSE `agent`/`change`; `POST /api/agent/start|input|resize|stop`; `GET /api/agent/files` | U1 (`TerminalHttpApi`, `TerminalApiClient`) | U2 (header/avisos/respuestas) y U3 (herramientas/ventana) |
| U1 → U2/U3 | Contrato Angular contenedor-hijos: `TerminalWindow` posee `TerminalUiState`; hijos presentacionales reciben `input()` y emiten `output()` (`start`, `select`, `open`, `respond`, `insertToXterm`, `moreRequested`, `minimizeRequested`, `toggleMaximizeRequested`, `togglePipRequested`, `closeRequested`, `menuRequested`, `retry`, `pathOpen`, `searchStateChange`, `actionResult`, etc.) | U1 base; U2/U3 amplían el contrato en sus componentes | U2, U3 y pruebas de integración |
| U1 → U2/U3 | `TerminalPreferencesStore` namespaced para último lanzador e historial (límite 20, más reciente primero, degradación) y `TerminalFeedback` para errores/confirmaciones | U1 | U2 y U3 (registro de respuestas/comandos y avisos) |
| U2 → U3 | `AgentTerminalHeader` enriquecido (CPU/RAM, contexto, Gates, `[Revisar artefacto]`, controles de ventana), `QuickCommandBar` (respuestas y base de `[...]`) y `WaitingNoticeBar` | U2 | U3 (extiende controles/ventana, `[...]`/Más comandos y acciones de xterm) |
| U1/U2 → U4 | Aplicación local real servida en `/app/terminal`, con flujo de inicio de sesión, xterm, aviso/Gate, respuesta rápida y revisión de artefacto; sin contrato de CI nueva | U1/U2 | U4 (`TerminalE2ETestBase`) |
| U3 → E2E (no dependencia de construcción) | Las herramientas de búsqueda/menús/PiP de U3 no son necesarias para el flujo crítico de US8.1; su presencia no altera el contrato E2E base | U3 | Documentación/validación manual futura |

## Walking skeleton y primera unidad del DAG

Cuando aplica el walking skeleton (`skeleton: on`), `u1-terminal-skeleton` es la primera unidad resuelta del DAG y debe ser un slice integrado mínimo que conecta piezas reales: UI `/app/terminal` → `[> Iniciar]` y `LauncherMenu` → `TerminalApiClient` → `POST /api/agent/start` → `TerminalLauncherPolicy`/`TerminalSession` (PTY) → `TerminalXtermArea` mostrando la sesión real, con `TerminalPreferencesStore` guardando el último lanzador. Su verificación humana puede ejecutarse en local con `npm start` y el flujo real de inicio de sesión; `U2`, `U3` y `U4` se apoyan en esa base sin sustituirla por mocks.

## Oportunidades de paralelismo

- `u3-window-tools` y `u4-e2e-playwright` no tienen arista entre sí: ambas dependen de `u1-terminal-skeleton` y `u2-header-context`, por lo que pueden construirse en paralelo una vez disponibles esas dependencias, cada una en su copia del proyecto.
- No hay otras unidades sin dependencia directa o transitiva en este DAG: `U1` es base de `U2`/`U3`/`U4` y `U2` es base de `U3`/`U4`.

## Verificación de topología

- Todos los nombres de `depends_on` existen en `units`; ningún unit depende de sí mismo; no hay ciclos.
- Cada arista corresponde a una necesidad real de código o pruebas: U2 consume el estado/UI base de U1; U3 necesita el header/QuickCommandBar de U2; U4 necesita la app real de U1/U2 para el flujo crítico.
