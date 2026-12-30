# User Flow — Ventana de terminal del agente (`/app/terminal`)

## Contexto y entradas

Flujo de usuario para las mejoras de `/app/terminal` según `scope-document.md` e `intent-backlog.md`, derivados de `intent-statement.md` (`aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/intent-capture/intent-statement.md`), de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/scope-definition/scope-document.md` y de `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/ideation/scope-definition/intent-backlog.md`. Respuestas confirmadas en `rough-mockups-questions.md` (Q1–Q8).

## Flujo feliz (camino principal)

```text
+------------------------------------------------------------------+
| 1. Operador abre /app/terminal                                   |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 2. Ventana flotante "Terminal del agente" (sin sesión)           |
|    Header: chip CPU/RAM, Gate, botón "Revisar artefacto"         |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 3. Pulsa Iniciar -> menú de launchers                            |
|    (último launcher e historial en localStorage)                 |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 4. Elige un launcher permitido                                   |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 5. POST /api/agent/start -> la allowlist valida el lanzador      |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 6. Se abre la sesión PTY; xterm muestra la sesión                |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 7. Chip de estado muestra CPU/RAM; contexto AI-DLC en el header  |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 8. Agente espera respuesta -> aviso aria-live + chip de Gate     |
|    Botón "Revisar artefacto" abre el archivo asociado            |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 9. Operador responde con un clic (comando rápido) o revisa       |
+------------------------------------------------------------------+
                             |
                             v
+------------------------------------------------------------------+
| 10. La sesión continúa; se detiene en menú ventana -> Detener    |
+------------------------------------------------------------------+
```

## Descripción del recorrido

- **Persona**: el dueño/desarrollador que usa el visor localmente (Q3 de `intent-statement.md`).
- **Disparador**: abrir `/app/terminal` en escritorio Windows con Chrome/Edge (Q5).
- **Precondiciones**: el servidor local responde en `127.0.0.1:5600` y `/api/agent/*` está disponible.
- **Pasos y respuesta del sistema**:
  1. Abrir `/app/terminal` → se muestra la ventana flotante "Terminal del agente" en estado vacío.
  2. Pulsar **Iniciar** → se abre el menú de launchers con el último launcher y el historial de comandos.
  3. Elegir un launcher permitido → el backend valida la allowlist y abre la sesión PTY.
  4. La terminal muestra la sesión; el chip de estado muestra CPU/RAM y el header muestra el contexto AI-DLC.
  5. Si el agente espera respuesta, aparece el aviso `aria-live` y un chip por Gate pendiente.
  6. El operador responde con un clic (comando rápido) o pulsa **Revisar artefacto** para abrir el archivo asociado.
- **Detener la sesión**: desde el menú de ventana → **Detener sesión**, o cerrando con `[x]` y confirmando en el diálogo.
- **Resultado de éxito**: sesión activa, estado y contexto visibles, respuesta enviada sin salir del visor.
- **Postcondición**: el último launcher queda guardado en `localStorage`; la sesión sigue disponible hasta detenerla (menú de ventana → Detener sesión) o cerrarla con `[x]` (diálogo de confirmación).

## Puntos de decisión y rutas de error

- **Launcher no permitido**: `/api/agent/start` responde con error RFC 9457 (`application/problem+json`) y la ventana muestra un mensaje claro; no se abre sesión (B-01, Q1 de `feasibility-questions.md`).
- **API o PTY no disponible**: la ventana muestra estado de error/offline con acción para reintentar; los controles se deshabilitan con explicación (Q6, Boceto 1 y estados de `wireframes.md`).
- **Picture-in-Picture no soportado**: el botón se muestra deshabilitado con título explicativo; la terminal sigue operativa (Q7 de `feasibility-questions.md`).
- **El agente no espera respuesta**: no se muestra el aviso ni el chip de Gate pendiente.
- **Gate pendiente sin artefacto asociado**: el botón "Revisar artefacto" queda deshabilitado hasta tener un archivo asociado.
- **Varios Gates pendientes**: se muestra un chip por Gate. El chip se selecciona únicamente con clic, `Enter` o `Espacio` (el foco al tabular no cambia la selección); la selección se conserva al mover el foco hacia `[Revisar artefacto]`. Con dos o más Gates pendientes y ninguno seleccionado, el chip activo por defecto es el primero de izquierda a derecha; al pulsar `[Revisar artefacto]` se abre el artefacto de ese Gate (regla en `wireframes.md`, Boceto 2b).
- **Fallo al exportar buffer**: se muestra un aviso de error y la sesión continúa.
- **`localStorage` no disponible o historial corrupto**: el menú sigue mostrando los launchers; el historial aparece vacío sin bloquear el inicio.
- **Cierre de la ventana con sesión activa**: se pide confirmación antes de cerrar (patrón actual de `ConfirmationDialogComponent`); detener la sesión equivale a cerrar con `[x]` y confirmar, o usar **Detener sesión** en el menú de ventana.

## Accesibilidad del flujo

- Navegación completa por teclado desde **Iniciar** hasta responder y cerrar menús; foco visible en cada paso (Q6).
- El aviso de espera se anuncia mediante región `aria-live="polite"`; los estados no dependen solo del color (Q6, Q7).
- Los menús se cierran con `Escape` y devuelven el foco al botón que los abrió.
- La barra de búsqueda de xterm tiene etiqueta visible y atajo de teclado; las rutas son enlaces enfocables (Q8).

## Pantallas y estados relacionados

- Ventana sin sesión (vacío), sesión activa (éxito), carga de sesión/estado (cargando), error de API o launcher no permitido (error) y permisos/API limitados (parcial), descritos en `wireframes.md`.
