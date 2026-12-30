# Checklist de accesibilidad — Ventana "Terminal del agente" (`/app/terminal`)

## Fuentes y objetivo

- **Requisitos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR3 WCAG 2.1 AA, NFR4 estados/degradación, FR2–FR7).
- **Historias y criterios**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (ACs de US1.2, US3.1–US3.3, US4.1–US4.2, US5.1–US5.3, US6.1–US6.2, US7.1–US7.5).
- **Bocetos y flujo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/wireframes.md` y `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/user-flow.md`.
- **Prácticas del equipo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md` (Angular + Tailwind + Font Awesome local, textos en español, pruebas BDD/unitarias/E2E).
- **Especificaciones**: `mockups.md`, `interaction-spec.md`, `design-system-mapping.md` y `refined-mockups-questions.md` (Q5 = A, Q6 = A).

**Objetivo**: WCAG 2.1 AA en toda la ventana `/app/terminal` (solo escritorio Windows con Chrome/Edge; ventana flotante redimensionable con ancho mínimo 640 px, sin diseño móvil).

## 1. Percebible

- [ ] **Contraste de texto**: todo texto normal cumple al menos 4.5:1 y el texto grande (>= 18 px negrita o >= 24 px) al menos 3:1, en tema claro y oscuro (header, chips, avisos, menús, diálogo, xterm). — AC7.1.5, NFR3.
- [ ] **Contraste de componentes/iconos**: bordes de controles, chips, campos, foco e iconos informativos cumplen al menos 3:1. — AC7.1.5, NFR3.
- [ ] **Estados no solo por color**: chip de Gate seleccionado usa icono de check + borde marcado + `aria-pressed="true"`; último lanzador usa check + `(Último)`; errores usan icono + texto + borde; aviso de espera usa icono + texto. — AC3.2.2, AC5.2.1, AC6.1.1, AC4.1.4, `wireframes.md` Boceto 2b.
- [ ] **Texto alternativo y etiquetas**: todos los botones de icono (`[-][#][PiP][x][⋮]`, `[...]`, cerrar) tienen `aria-label` o texto visible; iconos decorativos usan `aria-hidden="true"`. — AC7.1.1, AC7.2.1, AC7.3.1, NFR3.
- [ ] **Contexto y Gate legibles**: contexto AI-DLC y chips de Gate tienen texto completo (no solo icono/color); si el espacio es estrecho se usa wrap/scroll horizontal accesible sin ocultar información. — AC3.2.1, AC3.2.2, FR3.3–FR3.4.
- [ ] **Mensajes de error comprensibles**: errores de API/allowlist/portapapeles/exportación/PTY muestran icono + texto claro en español y `Reintentar` cuando aplica; nunca JSON crudo ni stack traces. — FR1.3, NFR4, `interaction-spec.md`.
- [ ] **Sin contenido parpadeante**: no hay destellos > 3 veces por segundo; animaciones de menús/spinner respetan `prefers-reduced-motion`. — NFR3, WCAG 2.3.1.

## 2. Operable

- [ ] **Navegación completa por teclado**: todas las funciones (iniciar, menús, chips de Gate, chip CPU/RAM enfocable en 640–1023 px con tooltip en foco, `[Revisar artefacto]`, respuestas, búsqueda, enlaces de rutas, copiar/exportar/limpiar/detener, cerrar diálogo, PiP) se operan sin ratón. — NFR3, `user-flow.md` accesibilidad.
- [ ] **Foco visible**: todos los controles enfocables muestran foco visible (mínimo 2 px, contraste 3:1); nunca `outline: none` sin reemplazo. — AC7.1.5, NFR3.
- [ ] **Controles deshabilitados con tooltip**: respuestas rápidas, `[...]`, `[Revisar artefacto]`, `[PiP]` no soportado y los ítems deshabilitados de menú usan `aria-disabled="true"` sin atributo `disabled` nativo, permanecen enfocables por teclado y exponen su explicación vía `aria-describedby`, ignorando clic/`Enter`/`Espacio`. - NFR3, `interaction-spec.md`.
- [ ] **Orden de tabulación lógico**: `[> Iniciar]` es el primer elemento enfocable de la ventana; sigue el orden visual header → comandos → aviso → búsqueda → xterm; sin trampas de teclado. — `wireframes.md` Boceto 1, NFR3.
- [ ] **Selector de Gate con teclado**: la selección cambia con clic, `Enter` o `Espacio`; el foco al tabular no cambia la selección; la selección persiste al mover el foco a `[Revisar artefacto]`; con 2+ Gates se selecciona el primero de izquierda a derecha por defecto. — AC3.2.2, AC3.2.3, AC3.3.2, FR3.4.
- [ ] **Menús (`role="menu"`)**: `[> Iniciar]`, `[⋮]` y `[...]` abren/cierran con clic/`Enter`/`Espacio`; flechas navegan ítems; `Escape` cierra; el foco vuelve al botón disparador; solo un menú abierto a la vez. — AC7.2.1, AC7.2.2, AC7.3.1, AC7.3.2, FR2.1, FR7.2–FR7.3.
- [ ] **Diálogo modal**: `ConfirmationDialogComponent` atrapa el foco mientras está abierto con foco inicial en el botón `Cancelar`; `Escape` o `Cancelar` cierran sin detener la sesión y devuelven el foco al disparador (`[⋮]` o `[x]`); al cerrar/ocultar la ventana (`Cerrar y detener` confirmado o `[x]` sin sesión) el foco pasa al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, `aria-expanded=false`), que reabre la terminal del agente; si falla la detención, el error se muestra en `role="alert"` dentro del diálogo y el foco pasa al botón principal de confirmación (`Detener sesión` o `Cerrar y detener`, según el origen), que permanece habilitado y pulsable. - AC7.4.2, NFR3, `interaction-spec.md` [ConfirmationDialog].
- [ ] **Búsqueda xterm**: se abre con `Ctrl+F` o desde el menú de ventana `[⋮] > Buscar en la terminal` con sesión activa; sin sesión activa `Ctrl+F` se ignora sin abrir la barra ni disparar error y `[⋮] > Buscar en la terminal` queda deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.`; `Enter`/`Shift+Enter` navegan siguiente/anterior; `Escape` cierra y devuelve foco a la terminal; etiqueta visible `Buscar`. — AC5.1.1, AC5.1.3, FR5.1.
- [ ] **Enlaces de rutas**: rutas de archivo del proyecto son enfocables y activables con `Enter`; rutas fuera del proyecto no se abren. — AC5.2.1, AC5.2.2, FR5.2.
- [ ] **Sin dependencia de tiempo**: no hay límites de tiempo para responder; el aviso de carga > 5 s ofrece `Reintentar` sin bloquear. — NFR4.

## 3. Comprensible

- [ ] **Idioma**: la página declara `lang="es"`; todos los textos, tooltips, `aria-label` y errores están en español (literales de comandos/launchers preservados). — `team-practices.md`, NFR3.
- [ ] **Etiquetas claras y consistentes**: `[> Iniciar]`, `[Revisar artefacto]`, `[⋮]` (Menú de ventana), `[...]` (Más comandos) mantienen etiqueta, posición y comportamiento consistentes en todos los estados. — FR7.1–FR7.3, AC7.1.1, AC7.2.1, AC7.3.1.
- [ ] **Estados predecibles**: sin cambios inesperados de contexto al enfocar o tabular; la selección de Gate no cambia al tabular; los menús no se cierran solos al perder foco de forma involuntaria. — FR3.4, AC3.2.3.
- [ ] **Errores accionables**: los errores explican qué pasó y ofrecen botón de acción (`Elegir lanzador` en allowlist; `Reintentar` en el resto); textos exactos en `interaction-spec.md`. - FR1.3, NFR4, Q4 = A.
- [ ] **Confirmación de acciones destructivas**: `Detener sesión` y `[x]` con sesión activa muestran diálogo con título y mensaje que explican la consecuencia; `Cancelar`/`Escape` mantiene la sesión. — AC7.4.2, FR7.4.
- [ ] **Ayuda contextual**: tooltips explicativos en controles deshabilitados (`[Revisar artefacto]` sin Gate/artefacto, respuestas y `[...]` sin sesión con `Inicia una sesión para usar este control.`, lanzadores con sesión activa con `Hay una sesión activa. Detenla para iniciar otro lanzador.`, `[PiP]` no soportado) y en controles de ventana, con etiquetas dinámicas de `[-]`/`[#]` (`Minimizar ventana`/`Restaurar ventana` y `Maximizar ventana`/`Restaurar tamaño`) y de `[PiP]` (`Abrir en Picture-in-Picture`/`Cerrar Picture-in-Picture`). — AC3.3.3, AC4.2.2, AC7.5.1, AC7.5.2, `interaction-spec.md`.

## 4. Robusto

- [ ] **Semántica y landmarks**: `<header>` para el header, `<main>` para el área xterm, `role="dialog"` con `aria-modal="false"` y `aria-labelledby` al `h2` "Terminal del agente"; en estado minimizado usa el único rol `role="dialog"` con `aria-label="Terminal del agente minimizada"`; un único `h2` por ventana. — AC7.1.1, `wireframes.md` notas de accesibilidad.
- [ ] **Encabezados jerárquicos**: título de ventana en `h2`; subtítulos de menús/diálogo en nivel inferior sin saltos. — NFR3.
- [ ] **Atributos ARIA correctos**:
  - `aria-haspopup="menu"` y `aria-expanded` en `[> Iniciar]`, `[⋮]` y `[...]`;
  - `aria-pressed` en chips de Gate;
  - `aria-live="polite"` y `role="status"` en aviso de espera y confirmaciones breves;
  - `role="alert"` o `aria-live` en errores;
  - `role="status"` en carga (`Conectando...`);
  - `aria-label` en botones de icono y `aria-describedby` en controles deshabilitados/tooltips. — FR3.4, FR4.1, FR7.1–FR7.3, AC7.1.1, AC4.1.1, AC4.1.4.
- [ ] **HTML válido y sin IDs duplicados**: componentes Angular standalone con plantillas semánticas y `<button>` nativos preferidos frente a `div role="button"`. — NFR3.
- [ ] **Gestión de foco**: foco inicial en `[> Iniciar]`; al abrir menús, foco al primer ítem; al cerrar, retorno al disparador; al minimizar con `[-]`, el foco pasa inmediatamente al botón `[^]` (`Restaurar ventana`), único control visible de la barra compacta; al reabrir la ventana cerrada desde `agent-terminal-toggle` (`aria-label="Terminal del agente"`) en `/app/terminal`, el foco entra en la ventana en `[> Iniciar]` (mismo foco inicial); con la ventana minimizada la región `aria-live="polite"` del aviso de espera permanece montada en el DOM (visualmente oculta con `sr-only`) para que el lector de pantalla anuncie el aviso (FR4.1, AC4.1.1); al abrir diálogo, foco inicial en el botón `Cancelar`; tras fallo al detener, foco en el botón principal de confirmación; al cancelar el diálogo (`Cancelar`/`Escape`), retorno al disparador (`[⋮]` o `[x]`); al cerrar/ocultar la ventana (`Cerrar y detener` confirmado o `[x]` sin sesión), foco al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, `aria-expanded=false`), que reabre la terminal del agente; en búsqueda, retorno a xterm al cerrar. - `interaction-spec.md`, NFR3.
- [ ] **Ventana redimensionada**: a ancho mínimo 640 px la estructura sigue siendo usable; chips hacen wrap/scroll accesible sin ocultar información; xterm ajusta con `FitAddon`; menús y diálogo no se cortan. — AC7.1.2, AC3.2.2, Q5 = A.

## 5. Componentes y estados cubiertos

| Componente | Estados a verificar | Criterios clave |
|---|---|---|
| `TerminalWindow` | vacío, cargando, éxito, error, parcial, minimizada, maximizada | landmarks, `role="dialog"` (en minimizada `role="dialog"` con `aria-label="Terminal del agente minimizada"`), foco inicial, foco en `[^]` al minimizar y en `[> Iniciar]` al reabrir desde `agent-terminal-toggle`; aviso `aria-live="polite"` montado con `sr-only` al minimizar, contraste |
| `AgentTerminalHeader` | default, loading, error, parcial, compact, disabled, no-session | dos filas, `aria-label` de controles, etiquetas dinámicas de `[-]`/`[#]` y `[PiP]`, wrap/scroll de chips; en `no-session` muestra `Gate: sin gates` sin chips aunque haya Gates pendientes en disco (FR4.2/AC4.1.2); con `aidlc-state.md` ilegible muestra `Gate: error` sin chips seleccionables |
| `SystemStatusChip` | default, loading, error, parcial | `role="status"`, `aria-label` del estado, degradación `CPU/RAM: No disponible` para fallo total y `n/d` solo en la métrica faltante en parcial; en 640–1023 px es enfocable con `tabindex="0"`, tooltip completo visible en hover y foco, y `aria-describedby` apuntando al tooltip del estado en todos los estados que muestran tooltip (OK/parcial: `CPU {cpu}% · RAM {ram}%`; error total: `No se pudieron leer las métricas de CPU y RAM.`) (WCAG 2.1 AA 1.4.13) |
| `GateChipGroup` + `ReviewArtifactButton` | no-session, empty, default, selected, disabled (sin Gates), disabled (Gate sin artefacto), parcial (`Gate no detectado`), error (`aidlc-state.md` ilegible) | `aria-pressed`, clic/`Enter`/`Espacio`, Tab no cambia selección; en `no-session` muestra `Gate: sin gates` sin chips aunque haya Gates pendientes en disco; botón deshabilitado con `aria-disabled="true"` sin `disabled` nativo, enfocable y con `aria-describedby` apuntando a su tooltip explicativo: **sin Gates / sin sesión** `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`; **error de lectura (`aidlc-state.md` ilegible)** `Revisar artefacto (no disponible). No se pudo leer el estado de Gates (aidlc-state.md).`; **Gate seleccionado sin artefacto** `Revisar artefacto (no disponible). Este Gate no tiene un artefacto asociado para revisar.` |
| `QuickCommandBar` | default, disabled, error, loading, manual / error (`aidlc-state.md`) | botones fuera del `aria-live`, tooltips de deshabilitado, foco; con sesión activa en modo manual o `aidlc-state.md` ilegible, respuestas y `[...]` permanecen habilitados (AC3.2.5, NFR4) |
| `WaitingNoticeBar` | empty, default, multiple, manual, error | `aria-live="polite"`, `role="status"`, texto no mezclado con botones |
| `TerminalSearchBar` | closed, no-session, default, empty, error | etiqueta visible `Buscar`, `role="search"`, contador, `Escape` devuelve foco; sin sesión no se abre (`Ctrl+F` ignorado) |
| `LauncherMenu` + `CommandHistoryList` | closed, open, session-active, empty, loading, partial, error | `role="menu"`, flechas, `Escape`, último lanzador con check + texto, lanzadores con `aria-disabled`/tooltip con sesión activa, historial accionable que inserta en xterm, historial vacío |
| `WindowMenuButton` + `WindowMenu` | closed, open, disabled, error | `aria-haspopup`/`aria-expanded`, `Escape`, retorno de foco, `aria-live` confirmaciones; `Buscar en la terminal` deshabilitado sin sesión con tooltip `Inicia una sesión para buscar en la salida.` |
| `MoreCommandsMenu` | closed, open, disabled | menú independiente, flechas, `Escape`, retorno de foco; sin sesión `[...]` deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para usar este control.` |
| `ConfirmationDialog` | closed, open, error | `role="dialog"`, `aria-modal="true"`, foco atrapado con foco inicial en `Cancelar`; `Escape`/Cancelar devuelve el foco al disparador; `Cerrar y detener` o `[x]` sin sesión mueven el foco al botón de icono robot de la barra de herramientas en `/app/terminal` (`data-testid="agent-terminal-toggle"`, `aria-label="Terminal del agente"`, `aria-controls="agent-terminal-panel"`, `aria-expanded=false`), que reabre la terminal del agente; error en `role="alert"` dentro del diálogo con foco al botón principal de confirmación (`Detener sesión`/`Cerrar y detener`) |
| `InlineAlert` + `FeedbackRegion` | hidden, error, success, loading, partial | `role="alert"`, `aria-live`, contraste, no solo color, botón de acción (`Elegir lanzador` en allowlist; `Reintentar` en el resto) |
| `TerminalXtermArea` | empty, loading, active, error, partial | `main` etiquetado, enlaces enfocables, estado vacío/carga/error accesible |
| `PipButton` / controles `[-]`/`[#]`/`[x]`/`[⋮]` | default, disabled, active/inactive, toggled | `aria-label`/`title` dinámicos, `aria-pressed` en `[PiP]` (`Abrir en Picture-in-Picture`/`Cerrar Picture-in-Picture`), no soportado con `aria-disabled="true"` sin `disabled` nativo y explicación vía `aria-describedby`, etiquetas dinámicas de `[-]`/`[#]` (`Minimizar ventana`/`Restaurar ventana`, `Maximizar ventana`/`Restaurar tamaño`), foco visible, `[-]` conserva sesión, `[#]` maximiza/restaura |

## 6. Pruebas de accesibilidad previstas (para Code Generation / Build and Test)

- [ ] **Revisión automatizada**: axe DevTools/Lighthouse sin fallos críticos/serios en la ventana y sus estados principales.
- [ ] **Teclado**: recorrer todo el flujo `Iniciar` → responder → `Revisar artefacto` → búsqueda (`Ctrl+F` y `[⋮] > Buscar en la terminal`) → menús → detener/cerrar sin ratón; verificar foco visible y orden lógico; comprobar que Tab no cambia el chip de Gate seleccionado.
- [ ] **Lector de pantalla**: probar con NVDA (Windows) o equivalente; verificar `aria-live` del aviso, `role="alert"` de errores, `aria-pressed` de chips, `aria-expanded` de menús y anuncio de diálogo.
- [ ] **Contraste**: medir pares texto/fondo y componentes/iconos en tema claro y oscuro (4.5:1 / 3:1).
- [ ] **Zoom**: comprobar 200 % y 400 % sin pérdida de contenido ni controles inalcanzables; ventana a 640 px sin corte de chips/menús.
- [ ] **Pruebas específicas de las historias**: AC1.2.2, AC3.1.3, AC3.2.2, AC3.2.3, AC3.3.3, AC4.1.1, AC4.1.4, AC4.2.2, AC5.1.3, AC5.2.2, AC6.1.2, AC6.2.3, AC7.1.1, AC7.1.2, AC7.1.3, AC7.1.4, AC7.1.5, AC7.2.2, AC7.2.4, AC7.2.5, AC7.2.6, AC7.3.2, AC7.4.2, AC7.5.2.
- [ ] **BDD/unitarias/E2E**: escenarios Gherkin en español para estados de accesibilidad y teclado; unitarias Angular/Karma para ARIA y gestión de foco; Playwright E2E base para el flujo crítico según `team-practices.md` (sin ejecutar Playwright en CI en esta primera versión).

## 7. Estado de la checklist en esta etapa

Todos los ítems quedan **planificados y pendientes de verificación en construcción** (no se marcó ninguno como verificado porque Refined Mockups no modifica código). La verificación se realizará en Code Generation y Build and Test conforme a `team-practices.md`.
