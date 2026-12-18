# Especificación funcional — Banner de recordatorios Pre-Construction

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md` y `contract-summary.md`.

## Alcance de U2

U2 implementa `PreConstructionRemindersService` y `PreConstructionBanner`: servicio raíz Angular con ACL HTTP/fetch-stream, estado reactivo y conexión al estado existente del visor; y banner global no bloqueante. U2 es propietario de C3, el contrato consumido por U3. No implementa la vista Diseño ni el renderer Mermaid.

## Workflows

### W1 — Cargar el intent seleccionado

1. `AppShellComponent` entrega al servicio el slug del intent seleccionado.
2. El servicio obtiene el token de sesión desde `/api/overview` si todavía no está cacheado.
3. Ejecuta `GET /api/pre-construction/reminders?intent=<slug>` y `GET /api/pre-construction/artifacts?intent=<slug>` en paralelo, con `x-viewer-token`, mismo origen y timeout HTTP de 5 s.
4. Valida/adapta los contratos C1 a las signals `configuration`, `applicability`, `prompts`, `databaseArtifact` y `uiMockupsArtifact`.
5. Mantiene el último estado válido si una lectura falla; publica el `Problem` RFC 9457 en `error`, limpia `loading` y permite reintentar.
6. Abre C2 mediante streaming `fetch` y conserva la suscripción al SSE/estado ya existente del visor para conocer la transición a Construction.
7. Calcula `bannerVisible` solo si el intent seleccionado está en Construction y existe algún recordatorio habilitado, pendiente y aplicable.

### W2 — Detectar la transición Inception → Construction

- El servicio consulta el estado del intent seleccionado mediante `ViewerDataService` / `ViewerStateService`.
- Los eventos del SSE existente del visor disparan una nueva lectura del detalle del intent; solo el cambio de estado del intent seleccionado a Construction habilita el banner.
- Los recordatorios nunca retienen ni bloquean el avance.
- Si no queda ningún recordatorio habilitado, pendiente y aplicable, la transición ocurre sin banner.

### W3 — Mantener la suscripción C2 mediante `fetch`

1. El servicio abre `GET /api/pre-construction/events?intent=<slug>` con `Accept: text/event-stream`, mismo origen y cabecera `x-viewer-token` obtenida en W1. No usa `EventSource` nativo para C2 porque este no permite enviar cabeceras personalizadas.
2. Al conectar o reconectar recibe snapshots `reminders` y `artifacts`, y actualiza las signals del servicio.
3. El parser consume el cuerpo en streaming, procesa campos SSE `id`, `event`, `data` y comentarios heartbeat, tolera fragmentación entre chunks y descarta payloads malformados sin derribar el servicio.
4. Guarda el último `id` recibido y lo envía en `Last-Event-ID` al reconectar. El servidor devuelve snapshot actual y no hace replay histórico.
5. Ante corte, error HTTP o fin inesperado del stream, cancela la lectura anterior, muestra `reconnecting` y reintenta con backoff exponencial acotado (1 s inicial, hasta 30 s). Al recibir snapshot tras reconexión, restablece `connected`.
6. Cambio de intent o destrucción del servicio aborta la lectura y evita que chunks tardíos de una suscripción anterior alteren signals del intent nuevo.

### W4 — Copiar prompt

1. La activación de teclado o clic en «Copiar prompt para la IA» toma `prompts[reminder]` del estado actual.
2. Copia el texto exacto al portapapeles y anuncia una confirmación accesible.
3. No modifica `configuration`, `status` ni la aplicabilidad. Un error del portapapeles se expone como aviso no bloqueante.

### W5 — Continuar a Construction

1. La acción común invoca `POST /api/pre-construction/reminders/continue` con `{ "intent": "<slug>" }` y `x-viewer-token`.
2. En cuanto el usuario activa la acción, navegación/avance continúa sin esperar la respuesta.
3. Con respuesta correcta, el servicio aplica el `RemindersState` y oculta el banner cuando ya no quedan recordatorios pendientes aplicables.
4. Si falla o supera 5 s, conserva el último estado válido y muestra error no intrusivo con «Reintentar».

### W6 — Desactivar un recordatorio

1. La acción «No volver a recordar en este intent» abre confirmación que aclara que el efecto afecta a todo el proyecto.
2. Cancelar cierra la confirmación sin llamada HTTP ni cambio de estado.
3. Confirmar llama `POST /api/pre-construction/reminders/{reminder}/disable` con el intent seleccionado y `x-viewer-token`.
4. El servicio aplica la configuración devuelta; `enabled` pasa a `false` y `status` permanece intacto.
5. Ante error o timeout se conserva el último estado válido y se permite reintentar.

### W7 — Cambiar de intent

1. Un nuevo slug incrementa la generación de carga, cancela la suscripción C2 anterior, cierra sus temporizadores y marca la nueva carga activa.
2. Ejecuta W1 para el nuevo intent; la configuración de proyecto permanece igual, mientras la aplicabilidad y los artefactos reflejan el intent nuevo.
3. Ninguna selección de intent escribe ni revierte estados persistidos.

### W8 — Compartir el servicio con U3 mediante C3

- U3 consume las signals y métodos expuestos en C3 (`load`, `copyPrompt`, `continueToConstruction`, `disableReminder`, `approveReminder`) y no llama C1/C2 directamente.
- La acción `approveReminder` utiliza `POST /api/pre-construction/reminders/{reminder}/approve` con `{ "intent": "<slug>" }` y token; el servicio refresca/actualiza sus signals para que banner y vista mantengan estado coherente.

### W9 — Errores no bloqueantes

- Cada operación HTTP tiene timeout de 5 s; el stream SSE tiene ciclo de reconexión propio.
- Los errores `application/problem+json` se normalizan a `Problem` con `type`, `title`, `status`, `detail` e `instance`.
- Una falla no borra el último estado válido, no impide navegar ni retrasa la transición a Construction.

## Estado observable del servicio

| Estado | Evento | Resultado |
|---|---|---|
| `loading=true` | Inicio/cambio de intent | Mostrar estado de carga; conservar el último estado válido si existe |
| `connecting` | Inicio del fetch-stream | Esperar respuesta y snapshot |
| `connected` | Snapshot/evento válido | Actualizar estado y ocultar aviso de conexión |
| `reconnecting` | Error/corte/EOF | Mostrar estado accesible y reintentar con backoff |
| Error HTTP | `Problem` RFC 9457 / timeout | Conservar signals válidas y mostrar aviso con reintento |
| `bannerVisible=true` | Construction y recordatorio aplicable pendiente | Mostrar un único banner agrupado |
| `bannerVisible=false` | No hay pending aplicable o el intent no está en Construction | Ocultar el banner |

```mermaid
stateDiagram-v2
    [*] --> loading
    loading --> connecting: carga inicial válida
    loading --> error: API/timeout falla
    connecting --> connected: snapshot recibido
    connecting --> reconnecting: error, corte o EOF
    connected --> reconnecting: error, corte o EOF
    reconnecting --> connecting: reintento con backoff
    error --> loading: reintentar
```

Texto alternativo: el servicio carga configuración/artefactos, abre la conexión C2 y llega a conectado cuando recibe snapshot. Los errores y cortes conservan el último estado y entran en reconexión o error con reintento, sin bloquear navegación.

## Reglas de accesibilidad y no bloqueo

- El banner es un `aside` no modal; no atrapa el foco ni interfiere con el router.
- Controles accesibles por teclado, foco visible y `aria-live="polite"` para confirmaciones/errores.
- El estado se comunica con texto y no depende únicamente del color.
- Añadir `data-testid` a cada elemento interactivo del banner y confirmación.

## Contratos y riesgo aceptado

- C1 y C2 son internos; U1 es propietario de HTTP/SSE y U2 es propietario de C3.
- C2 usa `fetch` streaming con mismo origen y `x-viewer-token`; el stream actual de estado del visor conserva su cliente existente.
- La respuesta C1 del PUT tiene el riesgo R-01 aceptado en Contract Design; U2 no edita configuración por interfaz, por lo que no llama a PUT en este alcance.
- Los cambios de tipo/método incompatibles de C3 requieren coordinación U2/U3 y actualización de pruebas de ambas unidades.
