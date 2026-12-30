# Mapa historia → unidad — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/interaction-spec.md` y `mockups.md`

## Asignación de historias

La asignación se generó a partir del plan de descomposición confirmado y aprobado.

| Story | Units | Directory | Reached through | Notas |
|---|---|---|---|---|
| US1.1 | U1 | `u1-terminal-skeleton` | — | Backend: allowlist, rechazo 400 RFC 9457 y pruebas de servidor. |
| US1.2 | U1 | `u1-terminal-skeleton` | — | Feedback de error de lanzador rechazado en la ventana. |
| US2.1 | U1 | `u1-terminal-skeleton` | — | Walking skeleton: `[> Iniciar]` → `/api/agent/start` → PTY → xterm y último lanzador. |
| US3.1 | U1; U2 | `u1-terminal-skeleton`; `u2-header-context` | — | U1 expone CPU/RAM en `GET /api/agent`; U2 construye el chip y sus estados. |
| US3.2 | U1; U2 | `u1-terminal-skeleton`; `u2-header-context` | — | U1 expone contexto/Gates; U2 construye el contexto y los chips de Gate. |
| US3.3 | U2 | `u2-header-context` | — | `[Revisar artefacto]` y apertura del artefacto del Gate seleccionado. |
| US4.1 | U2 | `u2-header-context` | — | `WaitingNoticeBar` y aviso accesible de espera/modo manual/error. |
| US4.2 | U2 | `u2-header-context` | — | `QuickCommandBar` con respuestas rápidas y edición de `Request Changes`. |
| US5.1 | U3 | `u3-window-tools` | — | `TerminalSearchBar`, búsqueda/resaltado en xterm, contador y error. |
| US5.2 | U3 | `u3-window-tools` | — | Rutas clicables confinadas y avisos de apertura. |
| US5.3 | U3 | `u3-window-tools` | — | Exportar buffer `.txt` desde `WindowMenu`. |
| US6.1 | U1 | `u1-terminal-skeleton` | — | `TerminalPreferencesStore`: último lanzador y degradación. |
| US6.2 | U1 | `u1-terminal-skeleton` | — | Historial de comandos limitado a 20 y persistencia segura. |
| US7.1 | U2; U3 | `u2-header-context`; `u3-window-tools` | — | U2 construye el contenido del header; U3 completa estructura/controles de ventana. |
| US7.2 | U3 | `u3-window-tools` | — | Menú de ventana `[⋮]` con Exportar/Copiar/Limpiar/Detener. |
| US7.3 | U3 | `u3-window-tools` | — | Botón `[...]` y menú Más comandos separado. |
| US7.4 | U3 | `u3-window-tools` | — | `stop` y `closeRequested` con `ConfirmationDialog`. |
| US7.5 | U3 | `u3-window-tools` | — | PiP con degradación explícita y controles de ventana. |
| US8.1 | U4 | `u4-e2e-playwright` | interface | Suite Playwright local ejecutada por el desarrollador; no se ejecuta en CI. |

## Pantallas, controles y comandos de mockups

| Superficie de `interaction-spec.md`/`mockups.md` | Unidad responsable | Notas |
|---|---|---|
| `/app/terminal` y ventana flotante | U1 (base) + U3 (controles/estructura final) | U1 construye la ventana y el flujo de sesión; U3 añade controles de ventana y estructura completa. |
| Header: inicio/título, CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]` | U1 (inicio/título base) + U2 | U2 compone y eleva eventos del header enriquecido. |
| Menú Iniciar e historial | U1 | Incluye último lanzador e historial de 20 comandos. |
| Barra de comandos rápidos (`Approve`, `Looks correct`, `Request Changes`, `Continue`) | U2 | Separada del texto del aviso. |
| Botón `[...]` y menú Más comandos | U3 | Extiende `QuickCommandBar` de U2 y añade `MoreCommandsMenu`. |
| Barra de aviso de espera/modo manual/error | U2 | `WaitingNoticeBar`, `aria-live="polite"`. |
| Área xterm, estados, enlaces y búsqueda | U1 (base) + U3 | U1 muestra la sesión; U3 añade búsqueda, rutas, export/copy/clear. |
| Barra de búsqueda | U3 | `TerminalSearchBar` con contador y error. |
| Menú de ventana `[⋮]` | U3 | `WindowMenu` con acciones y foco. |
| `ConfirmationDialog` para detener/cerrar | U3 | Reutiliza/amplía el diálogo existente. |
| Controles `[-]`, `[#]`, `[PiP]`, `[x]` y foco de ventana | U3 | Incluye degradación de PiP y cierre sin sesión. |
| Base E2E Playwright local | U4 | Recorre el flujo crítico local; no modifica CI. |

## Preocupaciones transversales

- **Estado extendido AI-DLC/métricas**: `U1` es dueño del backend (`TerminalHttpApi`, `TerminalContextProvider`, `SystemMetricsProvider`) y `U2` consume ese contrato en el header; US3.1/US3.2 figuran en ambas unidades y su `traceability.json` apunta a la unidad que entrega la superficie de UI (`U2`).
- **Ventana y controles**: `TerminalWindow` nace en `U1`, se amplía en `U2` con header/avisos/respuestas y en `U3` con menús/herramientas/ventana; las historias transversales US7.1 se comparten entre `U2` y `U3`, con target de traza en `U3`.
- **Persistencia y feedback**: `TerminalPreferencesStore` y `TerminalFeedback` pertenecen a `U1`; `U2` y `U3` los usan para registrar comandos/avisos sin acceder directamente a `localStorage`.
- **Pruebas E2E**: `U4` es un entregable no-runtime; depende de `U1`/`U2` para el flujo crítico y se declara como `library` con `Reached through: interface` porque lo ejecuta el desarrollador.

## Orden interno de implementación por unidad

- **U1:** política de allowlist → sesión PTY/SSE y contrato HTTP/estado → adaptadores `TerminalApiClient`/`TerminalPreferencesStore` → `LauncherMenu`/`TerminalXtermArea`/`TerminalFeedback`/`AgentTerminalHeader` base → `TerminalWindow` y flujo walking skeleton → pruebas BDD/unitarias/servidor.
- **U2:** `SystemStatusChip`/`GateChipGroup`/`ReviewArtifactButton` → `WaitingNoticeBar` → `QuickCommandBar` → integración en `AgentTerminalHeader`/`TerminalWindow` → pruebas de interacción y accesibilidad.
- **U3:** `TerminalSearchBar` y `searchStateChange` → `WindowMenu`/`MoreCommandsMenu`/`[...]` → rutas/`pathOpen`, export/copy/clear y `actionResult` → `ConfirmationDialog`, `stop`/`closeRequested` → controles `[-][#][PiP][x]` y pruebas de teclado/ventana.
- **U4:** alta de `@playwright/test` y configuración local → helper/arranque del servidor local → flujo crítico de extremo a extremo → documentación de ejecución local y verificación de que CI permanece intacto.

## Verificación de cobertura

- 19/19 historias de `stories.md` asignadas: `U1` (5), `U2` (5), `U3` (8), `U4` (1).
- Cada unidad tiene al menos una fila: `U1` (US1.1, US1.2, US2.1, US6.1, US6.2 y aportes en US3.1/US3.2), `U2` (US3.1, US3.2, US3.3, US4.1, US4.2 y aporte en US7.1), `U3` (US5.1, US5.2, US5.3, US7.1, US7.2, US7.3, US7.4, US7.5), `U4` (US8.1).
- No hay historias `Deferred` ni `GAP`; todas las historias tienen unidad responsable y target declarado en `traceability.json`.
