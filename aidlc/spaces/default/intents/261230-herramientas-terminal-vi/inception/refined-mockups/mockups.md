# Mockups refinados — Ventana "Terminal del agente" (`/app/terminal`)

## Fuentes y decisiones

- **Requisitos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR6).
- **Historias**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US1.1–US8.1, ACx.y.z).
- **Bocetos y flujo previos**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/wireframes.md` y `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/rough-mockups/user-flow.md`.
- **Prácticas del equipo**: `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`.
- **Respuestas de diseño**: `refined-mockups-questions.md` (Q1 = A, Q2 = B, Q3 = A, Q4 = A, Q5 = A, Q6 = A).

**Decisiones aplicadas**:

- Mockups de **alta fidelidad en Markdown**, sin archivos de imagen: layout ASCII anotado con medidas, espaciado, tokens existentes de Tailwind, jerarquía, interacciones y accesibilidad (Q1 = A).
- **Header en dos filas** (Q2 = B): fila 1 `[> Iniciar]`, título, chip CPU/RAM y controles `[-][#][PiP][x][⋮]`; fila 2 contexto AI-DLC, chips de Gate y `[Revisar artefacto]`.
- **Feedback**: errores inline, confirmaciones breves en región `aria-live`/toast no intrusivo, y `ConfirmationDialogComponent` para acciones destructivas (Q3 = A).
- **Copy**: todos los textos exactos están fijados en `interaction-spec.md` (Q4 = A).
- **Estados y redimensionado**: 5 estados en ventana y componentes; ancho mínimo 640 px, envoltura/scroll, sin diseño móvil (Q5 = A).
- **Sistema**: Tailwind + Font Awesome local, tema claro/oscuro, clases `btn`, Angular standalone con signals; mapeo en `design-system-mapping.md` sin crear código en esta etapa (Q6 = A).

## Leyenda de anotaciones

- `[12px]`, `[16px]`, `[24px]`, `[32px]` = espaciado sobre la escala Tailwind (3, 4, 6, 8) usada por el visor.
- `btn` = clase existente del visor; `btn-primary` = acción principal; `btn-ghost`/`btn-icon` = controles de icono con `aria-label`.
- Contraste mínimo: texto 4.5:1, componentes/iconos 3:1 (WCAG 2.1 AA); foco visible mínimo 2 px con contraste 3:1.
- Los estados nunca se comunican solo por color: siempre icono + texto + borde/marca (`aria-pressed`, `role="status"`, `aria-live`).

## Estructura de la ventana flotante

- **Punto de entrada**: ventana flotante "Terminal del agente" dentro de `/app/terminal`; `role="dialog"` con `aria-modal="false"` y `aria-labelledby` apuntando al `h2` "Terminal del agente".
- **Landmarks**: `<header>` para el header; `<main>` para el área xterm.
- **Regiones verticales** (de arriba abajo): header (2 filas), barra de comandos rápidos, barra de aviso `aria-live="polite"`, barra de búsqueda de xterm (cuando está activa), área xterm, menús/diálogo superpuestos.
- **Dimensiones**: ancho mínimo `640 px`; alto mínimo `360 px`; redimensionable en escritorio Windows (Chrome/Edge); al cambiar el tamaño el header envuelve, los chips hacen wrap o scroll horizontal accesible y xterm ajusta con `FitAddon`.
- **Minimizar/maximizar**: `[-]` minimiza a barra compacta con `[^]` para restaurar (conserva sesión PTY); `[#]` maximiza al viewport del área de trabajo y cambia a `[<>]` para restaurar tamaño; etiquetas y `aria-label` dinámicos según estado.
- **Comandos rápidos**: `Approve`, `Looks correct` y `Continue` envían de inmediato; `Request Changes` inserta el prefijo `Request Changes: ` en la línea de entrada de `xterm` sin enviarlo para que el operador complete y pulse `Enter`; si el envío falla no se borra el texto redactado en la línea de entrada de `xterm`.
- **Tokens visuales**: fondo de ventana y superficie con tokens claro/oscuro existentes; borde de ventana y sombra actuales; acento de foco con color primario del tema; estados de error/aviso usan icono + texto + borde y color semántico existente o mínimo token documentado en `design-system-mapping.md`.

## Pantalla 1 — Ventana sin sesión (estado vacío)

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU 12%  RAM 41%]   [-][#][PiP][x][⋮] |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: intent 261230-herramientas-terminal-vi                           |
| Fase: INCEPTION  Etapa: refined-mockups   [Gate: sin gates]      [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
| (sin barra de aviso: no hay sesión activa)                                         |
+------------------------------------------------------------------------------------+
|                                                                                    |
|      No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.            |
|      La sesión se abrirá en esta terminal.                                         |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Anotaciones**:

- Header en 2 filas (`px-[16px] py-[8px]`, gap `[8px]`); altura total objetivo `<= 88 px` para no restar altura útil a xterm. Fila 1: `[> Iniciar]` (`btn btn-primary`, icono play), título `h2`, chip CPU/RAM (`rounded-full border px-[12px] py-[4px]`, icono gauge), controles de ventana `[-][#][PiP][x][⋮]` a la derecha. Fila 2: contexto AI-DLC, texto visible `Gate: sin gates` (en el ASCII se dibuja como `[Gate: sin gates]`, notación visual) y `[Revisar artefacto]` (`btn`, deshabilitado con `aria-disabled="true"` y tooltip `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.`).
- Sin sesión activa (`sessionActive = false`) el header muestra siempre `Gate: sin gates` (sin chips de Gate) y `[Revisar artefacto]` permanece deshabilitado (`aria-disabled="true"`) **aunque `aidlc-state.md` tenga Gates pendientes en disco**; los chips de Gate y el aviso de espera aparecen solo al abrir la sesión (`sessionActive = true`) y detectar Gates pendientes (FR4.2, AC4.1.2). Sin sesión activa, botones de respuesta, `[Revisar artefacto]` y `[...]` quedan deshabilitados con `aria-disabled="true"` **sin atributo `disabled` nativo**, para permanecer enfocables por teclado y exponer su explicación vía `aria-describedby` (tooltip `Inicia una sesión para usar este control.` en respuestas/`[...]`/ítems deshabilitados de menú; tooltip `Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.` en `[Revisar artefacto]`), ignorando clic/`Enter`/`Espacio`; el mismo patrón aplica a los ítems deshabilitados de menú. Tal como piden FR2.4 y `wireframes.md` (Boceto 1). `[> Iniciar]` es el primer elemento enfocable.
- No se muestra barra de aviso porque no hay sesión ni Gate pendiente (FR4.2).
- El área xterm muestra el mensaje vacío centrado, sin controles inventados; `main` es landmark principal.
- Accesibilidad: `role="dialog"`/`aria-modal="false"`, `aria-labelledby` al `h2`, tooltip explicativo en controles deshabilitados, foco visible en `[> Iniciar]`, contraste AA en todo el texto (ver `accessibility-checklist.md`).

## Pantalla 2 — Ventana cargando estado inicial

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [Conectando...]   [-][#][PiP][x][⋮]    |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: cargando...    [Gate: ...]                          [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
|                                                                                    |
|      Cargando estado de la terminal...                                             |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Anotaciones**:

- Chip de estado muestra `Conectando...` con `role="status"` y `aria-live="polite"`; CPU/RAM muestran skeleton/spinner hasta tener datos; no se habilitan respuestas ni `[Revisar artefacto]` hasta conocer el estado real.
- Si el servidor responde con datos parciales, se muestra lo disponible y lo que falte como `n/d` solo en la métrica faltante (p. ej. `CPU 37%  RAM n/d`); si falla la lectura completa se usa `CPU/RAM: No disponible`, sin bloquear la ventana (FR3.2, NFR4).
- Tras 5 s sin respuesta se ofrece mensaje de reintento (ver `interaction-spec.md`, patrón de carga).

## Pantalla 3 — Sesión activa sin Gate pendiente (estado éxito)

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU 37%  RAM 62%]   [-][#][PiP][x][⋮] |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: intent 261230-herramientas-terminal-vi                           |
| Fase: INCEPTION  Etapa: refined-mockups   [Gate: sin gates]      [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
|                                                                                    |
| opencode                                                                           |
| $ aidlc --status                                                                   |
| > aidlc/spaces/default/intents/.../requirements.md  (ruta clicable)               |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Anotaciones**:

- Sesión activa: chip CPU/RAM actualizado en el mismo ciclo de estado de `GET /api/agent` (FR3.1); contexto AI-DLC visible (intent, fase y etapa) (FR3.3).
- Sin Gate pendiente: `Gate: sin gates` (sin corchetes en el texto visible; los corchetes son notación visual del ASCII) y sin barra de aviso; los botones de respuesta rápida quedan habilitados solo si hay Gate pendiente o modo manual ("Gate no detectado"), en caso contrario deshabilitados con tooltip "Disponible cuando haya un Gate pendiente." (FR2.4, FR4.2, FR4.3).
- Rutas de archivo del proyecto en la salida xterm son enlaces enfocables; rutas fuera del proyecto no se abren (FR5.2, NFR2).
- `[⋮]` abre el menú de ventana; `[...]` abre solo Más comandos (FR7.2, FR7.3).

## Pantalla 4 — Sesión activa con Gate pendiente y aviso de espera

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU 37%  RAM 62%]   [-][#][PiP][x][⋮] |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: intent 261230-herramientas-terminal-vi                           |
| Fase: INCEPTION  Etapa: refined-mockups   [Gate: rough-mockups] [Gate: requirements] [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
| (aria-live=polite) El agente espera tu respuesta: 2 Gates pendientes               |
+------------------------------------------------------------------------------------+
| Buscar: [Buscar en la salida...] [Anterior] [Siguiente]          1 de 3                    |
+------------------------------------------------------------------------------------+
| opencode                                                                           |
| $ aidlc ...                                                                        |
| > aidlc/spaces/default/intents/.../requirements.md  (ruta clicable)               |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Anotaciones**:

- **Chips de Gate** (un chip por Gate pendiente, en la fila 2): el primero de izquierda a derecha se selecciona por defecto si ninguno está seleccionado; el chip seleccionado muestra icono de check + borde marcado y `aria-pressed="true"`; la selección cambia con clic, `Enter` o `Espacio`, nunca solo por tabular; persiste al mover el foco a `[Revisar artefacto]` (FR3.4, `wireframes.md` Boceto 2b).
- **`[Revisar artefacto]`** habilitado con `aria-label` dinámico "Revisar artefacto de {etapa}"; abre el artefacto del Gate seleccionado (FR3.5).
- **Barra de aviso** con `aria-live="polite"` situada debajo de la barra de comandos rápidos y encima de la barra de búsqueda de xterm; los botones de respuesta están separados del texto del aviso (FR4.1, FR4.4).
- **Barra de búsqueda** visible cuando el operador la activa con `Ctrl+F` o desde `[⋮] > Buscar en la terminal` (con sesión activa; sin sesión `Ctrl+F` se ignora y la opción está deshabilitada con tooltip `Inicia una sesión para buscar en la salida.`): etiqueta visible `Buscar` asociada al campo, `Anterior`/`Siguiente`, contador y resaltado en xterm; `Escape` cierra y devuelve foco a la terminal (FR5.1).
- **Comandos rápidos**: `Approve`, `Looks correct` y `Continue` envían de inmediato; `Request Changes` inserta `Request Changes: ` en la línea de entrada de `xterm` sin enviar y mueve el foco a xterm; error de envío conserva el texto redactado en la línea de entrada.
- **Menú de inicio** (no abierto en este estado): al pulsar `[> Iniciar]` se abre con último lanzador destacado e historial accionable de hasta 20 comandos, más reciente primero; con sesión activa `[> Iniciar]` sigue disponible para consultar historial pero los lanzadores quedan deshabilitados con tooltip (FR2.1, FR6.2).

## Pantalla 5 — Error de API o lanzador rechazado

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU/RAM: No disponible]   [-][#][PiP][x][⋮] |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: ...                                   [Gate: sin gates] [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| ! No se puede iniciar la sesión: el lanzador seleccionado no está permitido.        |
|   [Elegir lanzador]                                                                |
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
|                                                                                    |
|      No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.            |
|                                                                                    |
+------------------------------------------------------------------------------------+
```

**Anotaciones**:

- Error inline dentro de la ventana, con icono de alerta + texto claro en español + botón de acción (`Elegir lanzador` en lanzador no permitido; `Reintentar` en el resto de errores); `role="alert"`/`aria-live="assertive"` o `polite` según corresponda; nunca solo color (FR1.3, Q3 = A).
- Si ya había una sesión activa, el error se muestra en una franja sobre la barra de comandos sin cerrar ni modificar la sesión PTY existente (FR1.2).
- El cuerpo RFC 9457 (`application/problem+json`) se traduce a mensaje claro; no se muestra JSON crudo, stack trace ni secretos/tokens (NFR2, NFR4).
- El chip CPU/RAM usa el texto único `CPU/RAM: No disponible` cuando falla la lectura por completo; si solo falta una métrica muestra `n/d` únicamente en esa métrica (p. ej. `CPU 37%  RAM n/d`) (FR3.2).
- Acción y foco del botón por tipo de error: lanzador rechazado (RFC 9457/allowlist) → botón `Elegir lanzador` (no `Reintentar`); no reenvía la misma petición rechazada; abre el menú `[> Iniciar]` y enfoca el primer lanzador permitido; fallo de conexión/PTY → botón `Reintentar`, reintenta iniciar la sesión con el último lanzador permitido y enfoca `[> Iniciar]` (o `xterm` si la sesión abre correctamente); fallo al cargar estado/métricas → botón `Reintentar`, repite la consulta de estado y mantiene el foco en `Reintentar` (o lo devuelve al chip de estado si la alerta se cierra).

## Pantalla 6 — Estados parciales

```text
+------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU 37%  RAM 62%]   [-][#][PiP][x][⋮] |
+------------------------------------------------------------------------------------+
| Contexto AI-DLC: intent 261230-herramientas-terminal-vi                           |
| Fase: INCEPTION  Etapa: refined-mockups   Gate no detectado      [Revisar artefacto]|
+------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]    |
+------------------------------------------------------------------------------------+
| (aria-live=polite) Modo manual: responde con los comandos rápidos                  |
+------------------------------------------------------------------------------------+
| Buscar: [Buscar en la salida...] [Anterior] [Siguiente]                                    |
+------------------------------------------------------------------------------------+
| opencode ...                                                                       |
+------------------------------------------------------------------------------------+
```

**Anotaciones** (uno o varios a la vez):

- **Gate no detectado**: si `aidlc-state.md` no permite detectar un Gate claro, se muestra el indicador "Gate no detectado" y los chips de respuesta quedan habilitados en modo manual (FR4.3, NFR4).
- **`aidlc-state.md` ilegible (`Gate: error`)**: con sesión activa, el header restaurado muestra `Gate: error` (sin chips seleccionables), igual que la barra compacta minimizada; `[Revisar artefacto]` queda deshabilitado con `aria-disabled="true"` sin `disabled` nativo, enfocable y con su tooltip vía `aria-describedby`; los botones de respuesta (`Approve`, `Request Changes`, `Looks correct`, `Continue`) y `[...]` permanecen habilitados (modo manual, ventana operativa; AC3.2.5, NFR4); la barra de aviso mantiene el mensaje exacto `No se pudo leer el estado de Gates (aidlc-state.md).` en `role="status"` + `aria-live="polite"`.
- **Contexto no disponible / Sin intent activo**: si no hay intent activo o `aidlc-state.md` no se puede leer, el header muestra "Sin intent activo" o "Contexto no disponible" respectivamente y la ventana sigue operativa (AC3.2.5, NFR4).
- **Picture-in-Picture no soportado**: `[PiP]` usa `aria-disabled="true"` **sin atributo `disabled` nativo**, permanece enfocable por teclado y expone la explicación "Picture-in-Picture no está disponible en este navegador." vía `aria-describedby` (ignora clic/`Enter`/`Espacio`); la terminal sigue operativa (FR7.5).
- **`localStorage` no disponible o historial corrupto**: el menú de inicio sigue operativo con lanzadores; historial vacío ("Sin comandos recientes") sin bloquear el inicio (FR6.4).
- **CPU/RAM no disponibles**: chip `CPU/RAM: No disponible` si falla la lectura total; si solo falta una métrica, `n/d` solo en esa métrica (p. ej. `CPU 37%  RAM n/d`), sin romper la ventana (FR3.2).
- **API caída en sesión activa**: franja inline con mensaje claro y `Reintentar`; la sesión visible no se borra de inmediato (NFR4).

## Ventana minimizada

```text
+------------------------------------------------------------------------------------+
| [robot] Terminal del agente   [CPU 37%  RAM 62%]   [Gate: rough-mockups]     [^]   |
+------------------------------------------------------------------------------------+
```

**Nota ASCII**: los corchetes de los chips son notación visual del mockup, no parte del texto visible real. En la barra compacta, `Gate: rough-mockups` (dibujado como `[Gate: rough-mockups]`) ilustra el caso de 1 Gate pendiente; con varios Gates pendientes se muestra `Gate: {N} pendientes` (p. ej. `Gate: 2 pendientes`), en modo manual `Gate: no detectado` y con `aidlc-state.md` ilegible `Gate: error`.

**Anotaciones**:

- La ventana se colapsa a una barra/chip compacto visible: se ocultan visualmente la fila 2 del header, la barra de comandos, el aviso, la búsqueda y el área xterm; la sesión PTY y el xterm permanecen activos e intactos en segundo plano. La región `aria-live="polite"` del aviso de espera permanece montada en el DOM visualmente oculta con `sr-only`, para que el lector de pantalla anuncie el aviso exigido por FR4.1 y AC4.1.1 aunque la barra visual esté colapsada.
- El control `[^]` (glifo/icono `fa-chevron-up`) tiene `aria-label="Restaurar ventana"` y `title="Restaurar ventana"`; al pulsarlo (o `Enter`/`Espacio`) restaura el tamaño y estado previos (incluida la sesión y la búsqueda abierta si la había) y devuelve el foco a `[-]`.
- Al minimizar con `[-]`, el foco pasa inmediatamente al botón `[^]` (`Restaurar ventana`), único control visible de la barra compacta. Al reabrir la ventana cerrada desde el botón robot `agent-terminal-toggle` (`aria-label="Terminal del agente"`) de la barra de herramientas de `/app/terminal`, el foco entra en la ventana en `[> Iniciar]` (mismo foco inicial que al abrir por primera vez).
- La barra compacta conserva título, chip CPU/RAM (con sus mismos estados de carga/error/parcial) y un indicador de Gate pendiente con estos casos exactos (texto visible sin corchetes; los corchetes del ASCII son notación visual): sin sesión activa (`sessionActive = false`) muestra siempre `Gate: sin gates` (sin chips) aunque `aidlc-state.md` tenga Gates pendientes en disco (`FR4.2`/`AC4.1.2`); los casos por número de Gates, modo manual y error aplican únicamente con `sessionActive = true`: 0 Gates pendientes → `Gate: sin gates`; 1 Gate pendiente → `Gate: {stage}` (ej. `Gate: rough-mockups`); 2 o más Gates pendientes → `Gate: {N} pendientes` (ej. `Gate: 2 pendientes`), alineado con el contador del aviso `aria-live="polite"` para no desbordar la barra compacta; modo manual / Gate no detectado → `Gate: no detectado`; error de lectura (`aidlc-state.md` ilegible) → `Gate: error`, manteniendo el detalle completo en la región `sr-only` `aria-live="polite"`. Si hay error inline crítico puede mostrarse un icono de alerta con texto accesible.
- Accesibilidad: `role="dialog"` con `aria-label="Terminal del agente minimizada"` como único rol de la barra compacta; foco visible en `[^]`; contraste AA; la restauración anuncia el estado recuperado.

## Ventana maximizada

```text
+--------------------------------------------------------------------------------------------+
| [> Iniciar]  [robot] Terminal del agente  [CPU 37%  RAM 62%]   [-][<>][PiP][x][⋮]        |
+--------------------------------------------------------------------------------------------+
| Contexto AI-DLC: intent 261230-herramientas-terminal-vi   [Gate: rough-mockups] [Revisar artefacto]|
+--------------------------------------------------------------------------------------------+
| [Approve] [Request Changes] [Looks correct] [Continue]                    [...]             |
+--------------------------------------------------------------------------------------------+
| (aria-live=polite) El agente espera tu respuesta: Approve / Request Changes                |
+--------------------------------------------------------------------------------------------+
| Buscar: [Buscar en la salida...] [Anterior] [Siguiente]                                             |
+--------------------------------------------------------------------------------------------+
| opencode                                                                                    |
| $ aidlc ...                                                                                 |
| ... área xterm ocupando el viewport disponible del área de trabajo ...                      |
+--------------------------------------------------------------------------------------------+
```

**Anotaciones**:

- La ventana maximizada ocupa el 100 % del ancho y alto disponible del área de trabajo de `/app/terminal`, conservando header en 2 filas, barras y xterm; se guarda el rectángulo (tamaño/posición) anterior para restaurar.
- El control `[#]` cambia a glifo/icono `[<>]` (`fa-compress`) con `aria-label="Restaurar tamaño"` y `title="Restaurar tamaño"`; al pulsarlo restaura el tamaño y la posición previos y el foco vuelve a `[#]`.
- El header, las barras y los menús/diálogo se mantienen dentro del viewport maximizado; xterm recalcula filas/columnas con `FitAddon` al cambiar de tamaño y el scroll queda dentro del área `main`.
- Accesibilidad: `aria-label`/`title` dinámicos de `[#]` (`Maximizar ventana` ↔ `Restaurar tamaño`) y `[-]` (`Minimizar ventana` ↔ `Restaurar ventana`); el cambio de tamaño no pierde foco ni contenido; contraste AA y foco visible.

## Menú de inicio (`[> Iniciar]`)

```text
+------------------------------------------------------------------------------------+
| (menú abierto, role="menu", aria-label="Menú de lanzadores"; sin título visible)   |
|   (Último) opencode        [Iniciar]   (deshabilitado si hay sesión activa)        |
|   claude                    [Iniciar]   (deshabilitado si hay sesión activa)        |
|   kiro-cli                  [Iniciar]   (deshabilitado si hay sesión activa)        |
|   Otro (solo terminal)      [Iniciar]   (deshabilitado si hay sesión activa)        |
|   ----------------------------------------------------------------                 |
|   Historial de comandos (más reciente primero, últimos 20; accionable)             |
|   > Approve                                                                        |
|   > Request Changes: ajustar estilos de la cabecera                                |
|   > continue                                                                       |
+------------------------------------------------------------------------------------+
```

**Anotaciones**: `aria-label="Iniciar sesión de terminal"`, `aria-haspopup="menu"`, `aria-expanded`; `role="menu"` con `role="menuitem"`; solo lanzadores permitidos (nunca no permitidos, B-01 / FR1.1); último lanzador con icono de check + texto "(Último)" (no solo color); **con sesión activa `[> Iniciar]` permanece habilitado** para abrir el menú y consultar el historial, mientras los lanzadores tienen `aria-disabled="true"` y tooltip `Hay una sesión activa. Detenla para iniciar otro lanzador.`; el historial es **accionable**: clic o `Enter`/`Espacio` en una entrada inserta el comando en la línea de entrada de `xterm` sin enviarlo automáticamente, cierra el menú y devuelve el foco a la terminal (cada entrada con `aria-label="Insertar comando en la terminal: {comando}"`); `Escape` cierra y devuelve foco a `[> Iniciar]`; historial vacío muestra "Sin comandos recientes" (FR2.1, FR6.1, FR6.2, FR6.4).

## Menú de ventana (`[⋮]`) y diálogo de detener/cerrar

```text
+------------------------------------------------------------------------------------+
| Menú de ventana (abierto, role="menu")                                             |
|   Exportar buffer                                                                  |
|   Copiar selección                                                                 |
|   Limpiar terminal                                                                 |
|   Buscar en la terminal   (tooltip/atajo: Ctrl+F)                                  |
|   Detener sesión                                                                   |
+------------------------------------------------------------------------------------+
```

**Anotaciones**: `[⋮]` con `aria-label="Menú de ventana"`, `aria-haspopup="menu"`, `aria-expanded`; `Buscar en la terminal` (tooltip/atajo `Ctrl+F`) abre la barra de búsqueda con sesión activa (mismo disparador que `Ctrl+F`), y sin sesión activa queda deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para buscar en la salida.` (`Ctrl+F` se ignora); acciones con confirmación breve en `aria-live` (copiar/exportar/limpiar) salvo fallo que muestra error claro; `Detener sesión` y `[x]` con sesión activa abren `ConfirmationDialogComponent` (`role="dialog"`, `aria-modal="true"`, foco atrapado, `Escape`/Cancelar mantiene la sesión); confirmar detiene PTY; Exportar buffer aquí y nunca en la barra de búsqueda (FR5.3, FR7.2, FR7.4).

## Menú Más comandos (`[...]`)

```text
+------------------------------------------------------------------------------------+
| Más comandos (abierto, role="menu")                                                |
|   Done                                                                             |
|   Go                                                                               |
|   aidlc --doctor                                                                   |
|   /aidlc --status                                                                  |
|   /aidlc --version                                                                 |
|   Park                                                                             |
+------------------------------------------------------------------------------------+
```

**Anotaciones**: `aria-label="Más comandos"`, `aria-haspopup="menu"`, `aria-expanded`; solo un menú abierto a la vez; activar un ítem (`Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version`, `Park`) **envía el comando de inmediato a la sesión** (siguiendo `quick-commands.ts`) y cierra el menú; sin sesión activa `[...]` está deshabilitado con `aria-disabled="true"` y tooltip `Inicia una sesión para usar este control.`; `Escape` cierra y devuelve foco; nunca abre el menú de ventana (FR7.3).

## Barra de búsqueda de xterm

```text
+------------------------------------------------------------------------------------+
| Buscar: [Buscar en la salida...] [Anterior] [Siguiente]  1 de 3  [x]                       |
+------------------------------------------------------------------------------------+
```

**Anotaciones**: etiqueta visible `Buscar` asociada con `for`/`id` al campo, `aria-label="Buscar en la salida de la terminal"`, `role="search"`; `Anterior`/`Siguiente` navegan coincidencias resaltadas; `0 resultados` cuando no hay; `Escape` cierra y devuelve foco a la terminal; sin "Exportar buffer" en esta barra (FR5.1, FR5.3, NFR3).

## Adaptación al redimensionar (sin móvil)

- **Evaluación por ancho de ventana**: todo el comportamiento responsivo se evalúa por el ancho de la propia ventana flotante (*container queries* / medida del contenedor), **no** por media queries de viewport (`md:`/`lg:` de Tailwind).
- **Ancho amplio (`>= 1024 px`)**: layout completo en 2 filas sin envoltura ni truncado; chip CPU/RAM con texto completo `CPU {n}%  RAM {n}%`; menús anclados y diálogo centrado.
- **Ancho medio (`768–1023 px`)**: envoltura permitida en fila 2 si falta espacio; chip CPU/RAM compacto `CPU {cpu}%` con tooltip `CPU {cpu}% · RAM {ram}%` (enfocable con `tabindex="0"` y `aria-describedby`); menús con scroll interno si hace falta.
- **Ancho estrecho (`640–767 px`, mínimo `640 px`)**: envoltura en fila 2; botones compactos o con scroll horizontal accesible si es necesario; chip CPU/RAM compacto con el mismo tooltip y accesibilidad; sin layout móvil. Por debajo de `640 px` la ventana no se reduce más (o aparece scroll horizontal controlado en el contenedor de la ventana).
- **Header**: fila 1 mantiene `[> Iniciar]`, título, CPU/RAM y controles; en anchos medio/estrecho, los chips de Gate y el contexto pueden envolver o pasar a una línea con scroll horizontal accesible (`overflow-x: auto`, foco visible, sin ocultar información).
- **Xterm**: `FitAddon` recalcula filas/columnas al cambiar el tamaño; el área `main` mantiene `min-height` usable y scroll interno.
- **Menús**: se posicionan dentro del viewport de la ventana, con scroll si exceden la altura; no se cortan.
- **Diálogo**: se ajusta con `max-width` y scroll interno en ventanas de 640 px.

## Mapa de historias a pantallas

| Historia | Pantalla(s) principal(es) |
|---|---|
| US1.1, US1.2 | Pantalla 5 (error de allowlist/API) y menú de inicio |
| US2.1 | Pantallas 1, 3, 4 y menú de inicio |
| US3.1 | Todas las pantallas (chip CPU/RAM) y Pantalla 6 (degradación) |
| US3.2, US3.3 | Pantallas 1, 3, 4, 5, 6 (header, chips de Gate, revisar artefacto) |
| US4.1, US4.2 | Pantalla 4 y Pantalla 6 (aviso y comandos rápidos) |
| US5.1, US5.2, US5.3 | Pantalla 4 (búsqueda/rutas) y menú de ventana (exportar buffer) |
| US6.1, US6.2 | Menú de inicio y Pantalla 6 (degradación) |
| US7.1–US7.5 | Header en todas las pantallas, menús 2 y 3, diálogo y [PiP] |
| US8.1 | Flujo completo de extremo a extremo (pantallas 1 → 4 → respuesta/revisión) |
