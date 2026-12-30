# Mapeo al sistema de diseño — Ventana "Terminal del agente" (`/app/terminal`)

## Fuentes y principios

- **Requisitos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`.
- **Historias**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`.
- **Bocetos y flujo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/wireframes.md` y `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/user-flow.md`.
- **Prácticas del equipo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`.
- **Decisiones de diseño**: `refined-mockups-questions.md` (Q1 = A, Q2 = B, Q3 = A, Q4 = A, Q5 = A, Q6 = A).

**Principios aplicados**:

- Frontend Angular 20 standalone + signals, Tailwind CSS + Font Awesome local, textos de UI en español, tema claro/oscuro y clases `btn` existentes (`team-practices.md`, `wireframes.md`).
- Sin librería externa nueva ni paleta nueva: se reutilizan los tokens de `web/tailwind.css` / `public/tailwind.css` y se documentan solo los tokens semánticos mínimos que hagan falta para estados de Gate, aviso, error, éxito y carga.
- Los estados nunca se comunican solo por color: icono + texto + borde/estado ARIA.
- En esta etapa **no se crean archivos de código**; los nombres de componentes nuevos son propuestas para Domain Design / Code Generation (Q6 = A).

## Tokens, escala y convenciones visuales

| Tema | Token / convención | Uso en `/app/terminal` |
|---|---|---|
| Superficie | Tokens de fondo/superficie claro/oscuro de `web/tailwind.css` | Fondo de ventana, header, barras, menús y diálogo |
| Texto | Tokens de texto primario/secundario existentes | Títulos, etiquetas, descripciones y placeholders |
| Borde | Token de borde existente | Separadores de filas, chips, campos y foco |
| Acento / foco | Color primario y anillo de foco existente | Foco visible (mínimo 2 px, contraste 3:1), botones primarios |
| `btn` / `btn-primary` | Clases existentes del visor | `[> Iniciar]`, `Elegir lanzador`, `Reintentar`, `Revisar artefacto`, acciones de diálogo |
| `btn-ghost` / `btn-icon` (o equivalente existente) | Botones de icono con `aria-label` | `[-][#][PiP][x][⋮]`, `[...]` |
| Espaciado | Escala Tailwind 4/8/16/24/32/48 (`[8px]`, `[16px]`, `[24px]`, `[32px]`) | Header `px-[16px] py-[8px]`, gap `[8px]`; barras `px-[16px] py-[4px]` |
| Radio | Radios existentes (`rounded-full` para chips, `rounded-md`/`rounded-lg` para ventana/menús) | Chips CPU/RAM y Gate; ventana y menús |
| Tipografía | Escala tipográfica existente del visor | `h2` de ventana, labels de chips, texto de terminal |
| Iconografía | Font Awesome local ya vendorizado | `fa-play` en Iniciar, `fa-microchip`/gauge en CPU/RAM, `fa-check` en chip seleccionado/último lanzador, `fa-triangle-exclamation` en errores, `fa-xmark`/`fa-ellipsis-vertical`/`fa-chevron-down`/`fa-chevron-up`/`fa-expand`/`fa-compress`/`fa-clone`/`fa-window-restore`/`fa-clipboard`/`fa-download`/`fa-trash`/`fa-magnifying-glass` |
| Estado éxito | Token semántico verde existente o `--color-success` mínimo | Confirmaciones breves, sesión activa |
| Estado aviso | Token semántico ámbar existente o `--color-warning` mínimo | Aviso de espera, `Gate no detectado`, degradación |
| Estado error | Token semántico rojo existente o `--color-danger` mínimo | Alertas inline, errores de portapapeles/API |
| Estado carga | Texto secundario + spinner/skeleton existente | `Conectando...`, carga de estado |
| Movimiento | Transiciones existentes; respetar `prefers-reduced-motion` | Apertura/cierre de menús y toasts no bloqueante |

> Si `web/tailwind.css` ya define tokens semánticos equivalentes, se usan esos; no se duplican nombres. Cualquier token mínimo añadido debe documentarse en el PR de construcción y cumplir contraste AA en claro y oscuro.

## Mapeo de componentes UI a Angular y sistema de diseño

| Componente UI | Componente Angular propuesto / existente | Ubicación | Clases / tokens Tailwind | Iconos Font Awesome | Reutilización / notas |
|---|---|---|---|---|---|
| Ventana flotante | `AgentTerminalComponent` (existente, ~882 líneas) como contenedor o split en componentes hijos | `src/app/terminal/terminal-view/agent-terminal.component.ts` | Tokens superficie/borde/radio existentes; `role="dialog"` | `fa-robot` opcional en título | Mantener integración con `ViewerDataService`, xterm y `ConfirmationDialogComponent`; no crear archivos en esta etapa |
| Header 2 filas | `AgentTerminalHeaderComponent` (nuevo, extraído/parte de `AgentTerminalComponent`) | `src/app/terminal/terminal-view/` | `px-[16px] py-[8px]`, `gap-[8px]`, flex-wrap | `fa-robot`, `fa-play`, `fa-microchip`, `fa-chevron-down`, `fa-chevron-up`, `fa-expand`, `fa-compress`, `fa-clone`, `fa-window-restore`, `fa-ellipsis-vertical` | Header actual se refactoriza en dos filas (Q2 = B); mantiene jerarquía de `wireframes.md` |
| Botón y menú Iniciar | `LauncherMenuComponent` (nuevo) + `StartSessionButtonComponent` o parte del header | `src/app/terminal/terminal-view/` | `btn btn-primary`, `rounded-md`, tokens de menú | `fa-play`, `fa-chevron-down`, `fa-check` (último) | Lista permitida `TERMINAL_LAUNCHERS` (`terminal-launchers.ts`); sin lanzadores no permitidos; `aria-haspopup="menu"`/`aria-expanded` |
| Historial de comandos | `CommandHistoryListComponent` (nuevo) o parte de `LauncherMenuComponent` | `src/app/terminal/terminal-view/` | Lista con tokens de texto/borde; truncado accesible | `fa-clock-rotate-left` opcional | Hasta 20 comandos recientes; `localStorage` con degradación; sin salida/archivos |
| Chip CPU/RAM | `SystemStatusChipComponent` (nuevo) | `src/app/terminal/terminal-view/` | `rounded-full border px-[12px] py-[4px]`, tokens estado | `fa-gauge-high` / `fa-microchip`; spinner en carga | Consume CPU/RAM del mismo ciclo de `GET /api/agent`; `role="status"` en carga; degradación `CPU/RAM: No disponible` para fallo total y `n/d` solo en la métrica faltante cuando es parcial |
| Contexto AI-DLC | `AidlcContextComponent` (nuevo) o parte del header | `src/app/terminal/terminal-view/` | Texto secundario, truncado con tooltip accesible | `fa-diagram-project` opcional | Muestra intent/fase/etapa; fallbacks `Sin intent activo` / `Contexto no disponible` |
| Chips de Gate | `GateChipsComponent` (nuevo) | `src/app/terminal/terminal-view/` | `rounded-full border`, estado seleccionado con borde/fondo + icono check; `aria-pressed` | `fa-check`, `fa-circle-dot` o `fa-flag` | Un chip por Gate; primer chip seleccionado por defecto; clic/`Enter`/`Espacio`; Tab no cambia selección |
| Revisar artefacto | `ReviewArtifactButtonComponent` (nuevo) o parte del header | `src/app/terminal/terminal-view/` | `btn`, estado deshabilitado con tokens apagados | `fa-file-lines` / `fa-up-right-from-square` | `aria-label` dinámico con etapa; tooltip cuando deshabilitado; abre artefacto seguro en visor |
| Barra de comandos rápidos | `QuickCommandBarComponent` (nuevo) o parte de `AgentTerminalComponent` | `src/app/terminal/terminal-view/` | `btn`, `gap-[8px]`, flex-wrap/scroll | `fa-check`, `fa-pen`, `fa-comment`, `fa-forward`; `fa-ellipsis` en `[...]` | `Approve`, `Request Changes`, `Looks correct`, `Continue`; `[...]` abre solo Más comandos |
| Menú Más comandos | `MoreCommandsMenuComponent` (nuevo) | `src/app/terminal/terminal-view/` | Tokens de menú, `rounded-md`, sombra existente | `fa-ellipsis` | `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park`; `role="menu"`, `Escape` |
| Barra de aviso | `WaitingNoticeBarComponent` (nuevo) | `src/app/terminal/terminal-view/` | Franja con tokens aviso, `px-[16px] py-[4px]`, borde/icono | `fa-hourglass-half` / `fa-bell` | `aria-live="polite"`, `role="status"`; separada de la barra de comandos |
| Barra de búsqueda xterm | `TerminalSearchBarComponent` (nuevo) | `src/app/terminal/terminal-view/` | `input` con tokens de campo, `btn`/`btn-icon` | `fa-magnifying-glass`, `fa-arrow-up`, `fa-arrow-down`, `fa-xmark` | Usa addon de búsqueda de xterm; `role="search"`, contador `aria-live`; sin Exportar buffer |
| Área xterm | `TerminalXtermAreaComponent` (nuevo) o parte de `AgentTerminalComponent` | `src/app/terminal/terminal-view/` | Contenedor `main` con tokens de terminal (tema xterm) | — | Mantiene `@xterm/xterm` + `FitAddon`; añade búsqueda, enlaces de rutas y exportar/copiar/limpiar |
| Menú de ventana | `WindowMenuComponent` (nuevo) + botón `[⋮]` | `src/app/terminal/terminal-view/` | Tokens de menú; `btn-icon` | `fa-ellipsis-vertical`, `fa-download`, `fa-copy`, `fa-eraser`, `fa-stop` | `aria-label="Menú de ventana"`, `role="menu"`, `Escape`, retorno de foco; `Detener sesión` y cierre usan diálogo |
| Diálogo de confirmación | `ConfirmationDialogComponent` (existente en `src/app/shared/confirmation-dialog/`) | `src/app/shared/confirmation-dialog/` | Tokens/estilos existentes del diálogo | `fa-triangle-exclamation` opcional | Reutiliza `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts` con dos entradas opcionales nuevas: `cancelLabel?: string` (por defecto `Cancelar`) y `errorMessage?: string` (cuando está presente, se renderiza dentro del diálogo con `role="alert"` para casos como `No se pudo detener la sesión. La sesión sigue activa.`); mantiene textos exactos de detener/cerrar y `aria-describedby` |
| Alertas inline | `InlineAlertComponent` (nuevo) | `src/app/terminal/terminal-view/` | Borde/fondo semántico, icono + texto + `btn` para `Elegir lanzador`/`Reintentar` | `fa-triangle-exclamation`, `fa-circle-check`, `fa-rotate-right` | `role="alert"`/`aria-live`; errores de allowlist/API/PTY/portapapeles/exportación; `Elegir lanzador` en lanzador no permitido, `Reintentar` en el resto |
| Región de feedback/toast | `FeedbackRegionComponent` (nuevo) o servicio de toast existente del shell | `src/app/shared/` o `src/app/terminal/terminal-view/` | Tokens de toast existentes; `rounded-md` | `fa-circle-check`, `fa-circle-info` | Confirmaciones breves `aria-live="polite"`; no bloquea la sesión |
| Botón PiP | `PipButtonComponent` o parte del header | `src/app/terminal/terminal-view/` | `btn-icon`, estado no soportado con `aria-disabled="true"` sin atributo `disabled` nativo | `fa-clone` / `fa-window-restore` | Reutiliza lógica actual de `documentPictureInPicture`; disponible: `aria-pressed` (`false`/`true`) con icono `fa-clone` (inactivo) o `fa-window-restore` (activo); no soportado: `aria-disabled="true"` sin `disabled` nativo, enfocable por teclado, con explicación vía `aria-describedby` e ignora clic/`Enter`/`Espacio` |
| Controles `[-]` / `[#]` | Parte del header (`WindowControlsComponent` propuesto) | `src/app/terminal/terminal-view/` | `btn-icon` | `fa-chevron-down` / `fa-chevron-up` (`[-]`/`[^]`), `fa-expand` / `fa-compress` (`[#]`/`[<>]`) | `[-]` minimiza manteniendo sesión; `[^]` restaura ventana; `[#]` maximiza; `[<>]` restaura tamaño; foco visible |
| Estados vacío/carga/error/parcial | `TerminalStateViewComponent` (nuevo) o `ng-template` en `AgentTerminalComponent` | `src/app/terminal/terminal-view/` | Tokens de texto secundario, spinner/skeleton existentes | `fa-terminal`, `fa-spinner`, `fa-triangle-exclamation` | Renderiza mensajes exactos de `interaction-spec.md`; `role="status"`/`alert` |

## Correspondencia con archivos existentes

- `src/app/terminal/terminal-view/agent-terminal.component.ts` — componente contenedor actual; concentra header, barras, xterm, PiP, `ConfirmationDialogComponent` y SSE. La construcción puede extraer componentes hijos standalone manteniendo su API pública y sus pruebas actuales.
- `src/app/terminal/terminal-view/terminal-view.component.ts` — vista `/app/terminal`; aloja el control existente que reabre la ventana flotante y recibe el foco al cerrarla: el botón de icono robot de la barra de herramientas con `data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `title="Terminal del agente"`, `aria-controls="agent-terminal-panel"` y `aria-expanded` (pasa a `false` al cerrarse la ventana); distinto del botón `Abrir terminal`.
- `src/app/terminal/terminal-view/terminal-launchers.ts` — catálogo estático de lanzadores de UI (`opencode`, `claude`, `kiro-cli`, `other` con comando vacío); la allowlist del backend es la fuente de verdad y el menú nunca muestra lanzadores no permitidos.
- `src/app/terminal/terminal-view/quick-commands.ts` — comandos rápidos actuales; se alinean con `Approve`, `Request Changes`, `Looks correct`, `Continue` y Más comandos.
- `src/app/shared/confirmation-dialog/confirmation-dialog.component.ts` — diálogo existente reutilizado para detener sesión y cerrar con sesión activa.
- `src/app/terminal/terminal-view/agent-terminal.component.spec.ts`, `terminal-launchers.spec.ts`, `quick-commands.spec.ts` — base de pruebas unitarias que se ampliará en Code Generation/Build and Test según `team-practices.md`.
- `web/tailwind.css` y `public/tailwind.css` — tokens y utilidades Tailwind (tema claro/oscuro); no se introduce una paleta nueva sin documentar el token mínimo en el PR.
- `server/routes/terminal-routes.ts` y `server/services/agent.ts` — contrato HTTP de `/api/agent` y `/api/agent/start` (allowlist y RFC 9457 en backend); la UI consume ese contrato sin duplicar validaciones de seguridad.
- `server/lib/http.ts` — utilidades RFC 9457 (`application/problem+json`) que los componentes de error deben mapear a copy claro en español.

## Reglas de estilo y consistencia

1. **Un solo lenguaje visual**: reutilizar `btn` y tokens existentes; no introducir iconos o fuentes externas distintas de Font Awesome local.
2. **Jerarquía**: header en dos filas (Q2 = B) para no quitar altura a xterm; acciones destructivas (`Detener sesión`, `Cerrar y detener`) usan estilo destructivo existente y confirmación modal.
3. **Estados no solo color**: chip de Gate seleccionado con check y borde; último lanzador con check + `(Último)`; errores con icono de alerta + texto + botón de acción (`Elegir lanzador` en lanzador no permitido; `Reintentar` en el resto).
4. **Espaciado consistente**: usar escala Tailwind 4/8/16/24/32/48; barras con `px-[16px]`, separaciones `gap-[8px]`, bloques `gap-[16px]`.
5. **Accesibilidad**: foco visible, contraste AA en claro/oscuro, `aria-label` en botones de icono y controles de ventana, `aria-expanded`/`aria-haspopup` en menús, `aria-pressed` en chips, `aria-live` en aviso/confirmaciones, `role="alert"` en errores (detalle en `accessibility-checklist.md`).
6. **Texto**: todo en español, con los literales de comandos/launchers preservados; copy exacto en `interaction-spec.md`.
7. **Sin código nuevo en esta etapa**: los nombres de componentes propuestos son un contrato de diseño para Domain Design/Code Generation; no se crearon archivos `.ts`/`.html`/`.css` en Refined Mockups.
