# Wireframes — Ventana de terminal del agente (`/app/terminal`)

## Contexto y entradas

Bocetos de baja fidelidad para las mejoras de `/app/terminal` descritas en `scope-document.md` e `intent-backlog.md`, derivados de `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/scope-definition/scope-document.md` y de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/scope-definition/intent-backlog.md`. Respuestas confirmadas en `rough-mockups-questions.md` (Q1–Q8).

Prácticas de UI seguidas: Tailwind + Font Awesome local, clases `btn` existentes, tema claro/oscuro, textos de UI en español y componentes Angular standalone con signals (Q4). Solo escritorio en Windows con Chrome/Edge; ventana flotante redimensionable y minimizable (Q5). WCAG 2.1 AA como línea base (Q6).

## Arquitectura de información

- Punto de entrada único: la ventana flotante **Terminal del agente** dentro de `/app/terminal` (Q1).
- Regiones (de arriba abajo): header, barra de comandos rápidos, barra de aviso de espera (`aria-live="polite"`), barra de búsqueda de xterm (cuando está activa), área de terminal xterm y menús desplegables (menú de inicio y menú de ventana).
- **Header** (Q1, Q3), igual en todos los bocetos: botón `[> Iniciar]` (menú de launchers), título y chip de estado CPU/RAM a la izquierda; chips de Gate y contexto AI-DLC al centro; botón `[Revisar artefacto]` y controles de ventana `[-][#][PiP][x]` más `[⋮]` a la derecha. El botón `[⋮]` tiene `aria-label="Menú de ventana"`, `aria-haspopup="menu"` y `aria-expanded` y abre el menú de ventana.
- **Botón `[> Iniciar]`** (Q1): vive en el **header** (no en la barra de comandos), abre el menú de launchers (`aria-haspopup="menu"`, `aria-expanded`) y se muestra en todos los bocetos, incluido el Boceto 3 con el menú desplegado.
- **Botón `[...]` de la barra de comandos**: abre únicamente **Más comandos** (no el menú de ventana) con `aria-label="Más comandos"`, `aria-haspopup="menu"` y `aria-expanded`; su menú contiene comandos rápidos secundarios y atajos (`Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park`). El menú de ventana se abre con `[⋮]`.
- **Aviso de espera** (Q7): barra propia con `aria-live="polite"` situada debajo de la barra de comandos rápidos y encima de la barra de búsqueda de xterm. Los chips de Gate viven únicamente en el header (un chip por Gate pendiente).
- **Regla de `[Revisar artefacto]`** (Q7): al seleccionar un chip de Gate (o si solo hay uno pendiente), el botón abre el artefacto de ese Gate. La selección de un chip cambia con clic, `Enter` o `Espacio` (no al tabular únicamente) y se marca con `aria-pressed="true"` más un indicador visual distinto del color (icono de check o borde marcado); la selección persiste al mover el foco con teclado hacia `[Revisar artefacto]`. Con dos o más Gates pendientes y ninguno seleccionado se selecciona por defecto el primer Gate pendiente de izquierda a derecha. Si no hay Gate ni artefacto asociado, el botón permanece deshabilitado con tooltip explicativo (`disabled` / `aria-disabled="true"`).
- **Productividad xterm** (Q8): búsqueda en barra superior del xterm; rutas clicables en la salida; exportar buffer en el menú de la ventana; historial de comandos y último launcher en el menú de inicio.
- **Sin sesión ni Gate pendiente**: los botones de respuesta rápida (`Approve`, `Request Changes`, `Looks correct`, `Continue`) y `[Revisar artefacto]` se muestran deshabilitados (`disabled` / `aria-disabled="true"`).

## Boceto 1 — Ventana sin sesión (estado vacío)

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente  [CPU 12% RAM 41%]  [> Iniciar]                        |
| [Gate: sin gates]                                                                  |
| Contexto AI-DLC: intento 261230-herramientas-terminal-vi                           |
| Fase: IDEATION   Etapa: rough-mockups   [Revisar artefacto]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| [Approve]  [Request Changes]  [Looks correct]  [Continue]  [...]                   |
|   (sin sesión ni Gate: respuestas y Revisar artefacto disabled / aria-disabled)    |
+------------------------------------------------------------------------------------+
|                                                                                    |
|       No hay sesión activa. Pulsa Iniciar y elige un launcher permitido.           |
|       La sesión se abrirá en esta terminal.                                        |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Accesibilidad (Boceto 1):** encabezado `h2` ("Terminal del agente") referenciado por `aria-labelledby`; landmarks `header` (cabecera) y `main` (área xterm); punto de entrada de teclado: botón **Iniciar** del header (primer elemento enfocable), que abre el menú de launchers con `aria-haspopup="menu"` y `aria-expanded`. Sin sesión activa ni Gate pendiente, `[Revisar artefacto]` y los botones de respuesta se muestran deshabilitados (`disabled` / `aria-disabled="true"`). El botón `[⋮]` del header abre el menú de ventana; `[...]` en la barra de comandos abre solo **Más comandos**.

## Boceto 2 — Sesión activa con Gate pendiente y aviso de espera

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente  [CPU 37% RAM 62%]  [> Iniciar]                        |
| [Gate: rough-mockups]                                                              |
| Contexto AI-DLC: intento 261230-herramientas-terminal-vi                           |
| Fase: IDEATION   Etapa: rough-mockups   [Revisar artefacto]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| [Approve]  [Request Changes]  [Looks correct]  [Continue]  [...]                   |
+------------------------------------------------------------------------------------+
| (aria-live=polite)  El agente espera tu respuesta: Approve / Request Changes       |
+------------------------------------------------------------------------------------+
| [Buscar en la salida...]  [Anterior] [Siguiente]                                   |
+------------------------------------------------------------------------------------+
| opencode                                                                           |
| $ aidlc ...                                                                        |
| > aidlc/spaces/default/intents/.../requirements.md  (ruta clicable)                |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

Nota: "Exportar buffer" vive únicamente en el menú de la ventana (Boceto 4) y no en la barra de búsqueda (Q8). El botón `[...]` de la barra de comandos abre **Más comandos**; el menú de ventana se abre con `[⋮]`.

**Accesibilidad (Boceto 2):** encabezado `h2` ("Terminal del agente"); landmarks `header` y `main`; región viva `aria-live="polite"` para el aviso; chip de Gate con texto e icono (no solo color) y foco visible; botón **Revisar artefacto** con `aria-label` que nombra el artefacto asociado; punto de entrada de teclado en la barra de búsqueda (`Ctrl+F` o foco al campo) y en la barra de comandos rápidos.

## Boceto 2b — Sesión activa con dos Gates pendientes

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente  [CPU 37% RAM 62%]  [> Iniciar]                        |
| [Gate: rough-mockups ✓]  [Gate: requirements]                                      |
| Contexto AI-DLC: intento 261230-herramientas-terminal-vi                           |
| Fase: IDEATION   Etapa: rough-mockups   [Revisar artefacto]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| [Approve]  [Request Changes]  [Looks correct]  [Continue]  [...]                   |
+------------------------------------------------------------------------------------+
| (aria-live=polite)  El agente espera tu respuesta: 2 Gates pendientes              |
+------------------------------------------------------------------------------------+
| [Buscar en la salida...]  [Anterior] [Siguiente]                                   |
+------------------------------------------------------------------------------------+
| opencode                                                                           |
| $ aidlc ...                                                                        |
| > aidlc/spaces/default/intents/.../requirements.md  (ruta clicable)                |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Regla con varios Gates:** seleccionar `[Gate: rough-mockups]` y pulsar `[Revisar artefacto]` abre el artefacto `wireframes.md` de esa etapa; seleccionar `[Gate: requirements]` abre el artefacto de requisitos de esa etapa. La selección de un chip cambia con clic, `Enter` o `Espacio` (el foco al tabular no cambia la selección) y se marca con `aria-pressed="true"` más un indicador visual distinto del color (check o borde marcado); persiste al mover el foco con teclado hacia `[Revisar artefacto]`. Si solo hay un Gate pendiente y ningún chip seleccionado, `[Revisar artefacto]` abre el de ese Gate; con dos o más Gates pendientes y ninguno seleccionado, se selecciona por defecto el primer Gate pendiente de izquierda a derecha. Sin Gate o sin artefacto asociado, el botón queda deshabilitado con tooltip explicativo (`aria-disabled="true"`).

**Accesibilidad (Boceto 2b):** encabezado `h2` ("Terminal del agente"); landmarks `header` y `main`; chips de Gate enfocables por teclado con texto e icono; región viva `aria-live="polite"` para el aviso; punto de entrada de teclado en el primer chip de Gate y en la barra de comandos rápidos.

## Boceto 3 — Menú de inicio con launchers, historial y último launcher

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente  [CPU 12% RAM 41%]  [> Iniciar]                        |
| [Gate: sin gates]                                                                  |
| Contexto AI-DLC: intento 261230-herramientas-terminal-vi                           |
| Fase: IDEATION   Etapa: rough-mockups   [Revisar artefacto]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| Iniciar (abierto):                                                                 |
|   (último) opencode   [Iniciar]                                                    |
|   claude              [Iniciar]                                                    |
|   kiro-cli            [Iniciar]                                                    |
|   Otro (solo terminal)[Iniciar]                                                    |
|   Historial de comandos (más reciente primero):                                    |
|     Approve                                                                        |
|     Request Changes: ajustar estilos de la cabecera                                |
|     continue                                                                       |
+------------------------------------------------------------------------------------+
```

**Accesibilidad (Boceto 3):** encabezado `h2` ("Terminal del agente"); landmarks `header` y `main`; punto de entrada de teclado: botón **Iniciar** del header (abre el menú) con `aria-haspopup="menu"` y `aria-expanded`; menú `role="menu"` con `role="menuitem"` por launcher; selector del último launcher e historial de comandos con foco visible; cierre con `Escape`; retorno del foco al botón **Iniciar** al cerrar. Los launchers no permitidos no aparecen en el menú (allowlist del backend, B-01).

## Boceto 4 — Menú de ventana y exportar buffer

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente  [CPU 37% RAM 62%]  [> Iniciar]                        |
| [Gate: rough-mockups]                                                              |
| Contexto AI-DLC: intento 261230-herramientas-terminal-vi                           |
| Fase: IDEATION   Etapa: rough-mockups   [Revisar artefacto]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| Menú de ventana (abierto):                                                         |
|   Exportar buffer                                                                  |
|   Copiar selección                                                                 |
|   Limpiar terminal                                                                 |
|   Detener sesión                                                                   |
+------------------------------------------------------------------------------------+
```

**Accesibilidad (Boceto 4):** encabezado `h2` ("Terminal del agente"); landmarks `header` y `main`; punto de entrada de teclado: botón `[⋮]` del header con `aria-label="Menú de ventana"`, `aria-haspopup="menu"` y `aria-expanded`, y controles de ventana con foco visible; botones con `aria-label` descriptivo; foco atrapado solo en el diálogo de confirmación de cierre; `Escape` cierra el menú; **Exportar buffer** y **Detener sesión** anuncian su resultado con `aria-live`.

## Estados de pantalla

| Estado | Ventana sin sesión / Arranque | Sesión activa | Menú de inicio / ventana |
|---|---|---|---|
| Vacío | Mensaje "No hay sesión activa" + CTA Iniciar; respuestas y `[Revisar artefacto]` deshabilitados (`disabled` / `aria-disabled="true"`) | n/a (sin sesión) | Menú sin historial de comandos |
| Cargando | Chip "Conectando..." con `role=status` | Chip de estado con spinner/skeleton para CPU/RAM | Indicador mientras carga el historial |
| Éxito | Conexión lista; respuestas y `[Revisar artefacto]` siguen deshabilitados hasta tener Gate pendiente | Sesión abierta y chip actualizado; CPU/RAM visibles; Gate y aviso si aplica | Launchers e historial de comandos disponibles |
| Error | Launcher rechazado (RFC 9457) o error de conexión/API en tono claro, con acción Reintentar | API caída en sesión activa, con mensaje claro | Fallo al exportar o al detener sesión, con aviso |
| Parcial | Sin permisos de PTY/API: controles deshabilitados con explicación | Picture-in-Picture no disponible: botón deshabilitado con título; si no se detecta un gate claro en `aidlc-state.md`: indicador "Gate no detectado" y chips de respuesta habilitados en modo manual | Historial parcial o corrupto: se ignora y se muestra vacío |

## Notas de accesibilidad transversales

- WCAG 2.1 AA: contraste mínimo 4.5:1 en texto y 3:1 en componentes; foco visible (nunca `outline: none` sin reemplazo); navegación completa por teclado; `Escape` cierra menús y diálogo de confirmación (Q6).
- Estados nunca comunicados solo por color: los chips llevan texto e icono (Q6, Q7).
- Encabezado `h2` único por ventana; `role="dialog"` con `aria-modal="false"` y `aria-labelledby` (patrón actual de la ventana flotante).
- Área de terminal xterm: la barra de búsqueda tiene etiqueta visible y `aria-label`; los enlaces de rutas usan elemento enfocable con texto visible.
- Controles deshabilitados sin sesión o sin Gate/artefacto asociado usan `disabled` y `aria-disabled="true"` con tooltip explicativo.
- `[⋮]` abre el menú de ventana (`aria-label="Menú de ventana"`); `[...]` en la barra de comandos es **Más comandos** (`aria-label="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded`).
