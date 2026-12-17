# Architecture Decision Records — Recordatorios opcionales de Pre-Construction

## ADR-001: Separar dominio de recordatorios, lectura de artefactos de diseño y rutas HTTP en el servidor

## Status: Accepted

## Date: 2026-12-17

## Context

El visor necesita una configuración de proyecto (`optionalPreConstructionReminders`), reglas de dominio (defaults, máquina de estados, prompts autogenerados) y lectura de solo lectura de `database-schema.md` y `ui-mockups.md` del intent. El servidor existente ya separa servicios de dominio (`server/services`), manejadores de rutas (`server/routes`) y utilidades seguras de archivos; las reglas del equipo exigen errores RFC 9457 y Angular para la UI nueva.

## Decision

Se crean tres componentes en el servidor: `PreConstructionReminders` (dominio: configuración, defaults, estados, prompts y persistencia en el almacén local), `PreConstructionDesign` (lectura segura de los artefactos de diseño del intent seleccionado) y `PreConstructionRoutes` (rutas HTTP con validación y RFC 9457). `PreConstructionReminders` consulta a `PreConstructionDesign` y `PreConstructionRoutes` compone a ambos.

## Consequences

### Positive
- Las reglas de dominio se prueban sin HTTP ni Angular y sin acceso real al árbol `aidlc/`.
- La lectura de archivos queda confinada y separada de la lógica de estados.
- El contrato HTTP queda aislado para poder evolucionar sin tocar el dominio.

### Negative
- Más módulos que mantienen y cablean la composición en `route-adapters.ts`.
- Requiere definir el contrato HTTP entre rutas y dominio.

### Neutral
- La seguridad se mantiene: no se edita `memory.md`, `aidlc-state.md` ni `audit/`; las rutas de lectura usan las utilidades seguras existentes y las escrituras solo tocan la configuración local del visor. No se introduce autenticación nueva.

## Alternatives Rejected

- **Mezclar dominio y rutas en un único componente:** rechazado porque acopla la máquina de estados al contrato REST y complica las pruebas unitarias.
- **Repartir la lógica en los módulos existentes de workspace/aidlc:** rechazado porque mezcla una responsabilidad nueva con la lectura del estado AI-DLC existente y aumenta el riesgo de romper el visor actual.

## References

- `requirements.md` FR1, FR2, FR3, FR4; `architecture.md` (CodeKB); `code-structure.md` (CodeKB).

---

## ADR-002: Guardar la configuración de proyecto en el almacén local existente del visor

## Status: Accepted

## Date: 2026-12-17

## Context

El alcance confirmó que la configuración de `optionalPreConstructionReminders` es solo a nivel de proyecto. El visor ya persiste configuración local en `data/viewer.db` (SQLite vía `node:sqlite`) con respaldo JSON `data/viewer.json` mediante `server/infra/db.ts`. La edición de configuración desde la interfaz queda fuera de alcance.

## Decision

La configuración se persiste en el almacén clave/valor existente (`server/infra/db.ts`) bajo la clave exacta `preconstruction.reminders`, reutilizando la persistencia SQLite/JSON en `data/` (`data/viewer.db` o `data/viewer.json`). El valor guardado es un objeto JSON con `{ database: { enabled, mode, artifact, format, status }, uiMockups: { enabled, mode, tool, artifact, externalUrl, status } }`. La API del servidor expone lectura y las transiciones de estado necesarias (`GET/PUT /api/pre-construction/reminders`); la reactivación de recordatorios desactivados se hace por esa API documentada o editando la clave en la configuración local (`data/viewer.json`), ya que la UI de configuración queda fuera de alcance.

## Consequences

### Positive
- Reutiliza la persistencia portable existente sin introducir un archivo nuevo ni migraciones de formato.
- La configuración sobrevive entre reinicios y sigue el mismo patrón que el resto de ajustes del visor.

### Negative
- La reactivación de recordatorios desactivados («No volver a recordar en este intent») requiere configuración local o API documentada, al no haber UI de configuración en esta iteración.

### Neutral
- No afecta a la fuente de verdad AI-DLC (`aidlc/` sigue siendo la verdad del estado del intent).

## Alternatives Rejected

- **Archivo JSON/YAML nuevo en la raíz del proyecto:** rechazado porque duplica el mecanismo de persistencia y expone un archivo más fuera de `data/`.
- **Archivo dentro del registro del intent:** rechazado porque el alcance confirmó configuración solo por proyecto, no por intent.

## References

- `requirements.md` FR1.5; `architecture.md` (persistencia local); `scope-document.md`.

---

## ADR-003: Ubicar los artefactos de diseño en una carpeta canónica del intent seleccionado

## Status: Accepted

## Date: 2026-12-17

## Context

La vista de Diseño y la detección de artefactos (`drafted`/`pending`) necesitan una ubicación predecible para `database-schema.md` y `ui-mockups.md`, y los prompts deben indicar dónde generarlos. El visor trabaja sobre un intent seleccionado dentro del árbol `aidlc/`.

## Decision

Los artefactos residen en `<record>/inception/pre-construction/database-schema.md` y `<record>/inception/pre-construction/ui-mockups.md` del intent seleccionado. El visor los busca solo en esa carpeta y los prompts indican esa ruta. La lectura usa las utilidades seguras existentes (sin salir del registro del intent).

## Consequences

### Positive
- Ruta determinista y fácil de mostrar en la vista de Diseño.
- Evita búsquedas ambiguas por nombre y riesgos de leer archivos fuera del intent.

### Negative
- Si un usuario genera los artefactos en otra carpeta, la vista de Diseño no los detectará.

### Neutral
- Los textos de los prompts dejan de nombrar solo el archivo y pasan a incluir la ruta canónica.

## Alternatives Rejected

- **Buscar por nombre en cualquier parte del registro del intent:** rechazado por ambigüedad si existen duplicados y por coste de recorrer todo el árbol.
- **Guardar los artefactos en la raíz del proyecto:** rechazado porque mezcla artefactos del intent con archivos del proyecto y rompe el confinamiento al árbol AI-DLC.

## References

- `requirements.md` FR3.4, FR4.2, FR4.4; `domain-design-questions.md` Q5.

---

## ADR-004: Máquina de estados explícita con apagado a nivel de proyecto confirmado

## Status: Accepted

## Date: 2026-12-17

## Context

El modelo de estado permite `pending`, `drafted`, `approved` y `skipped`. La revisión de requisitos señaló que la desaparición del artefacto no debe pisar `approved`/`skipped` ni reactivar el banner tras la transición, y que «No volver a recordar en este intent» afecta a todo el proyecto al ser la configuración solo de proyecto.

## Decision

Transiciones permitidas: `pending` → `drafted` al detectar el artefacto en el intent seleccionado; `drafted` → `approved` por acción del usuario en la vista de Diseño; `pending`/`drafted` → `skipped` con «Continuar a Construction»; `enabled: false` con «No volver a recordar» tras confirmación que indica que afecta a todo el proyecto; la desaparición del artefacto en el intent seleccionado solo revierte `drafted` → `pending` y nunca modifica `approved`/`skipped`; la aparición del artefacto no modifica `enabled: false`. El estado persistido (`status`, `enabled`) es de proyecto: cambiar el intent seleccionado no lo modifica. El banner solo se muestra si algún recordatorio tiene `enabled: true` y `status: pending`. La reactivación se documenta vía configuración local/API.

## Consequences

### Positive
- Reglas deterministas y probables con pruebas unitarias de la máquina de estados.
- El banner no reaparece tras la transición y no se reactiva por la aparición de un artefacto.

### Negative
- El usuario que desactiva los recordatorios necesita usar configuración local o API para volver a activarlos en esta iteración.

### Neutral
- La etiqueta visible «No volver a recordar en este intent» se mantiene por requisito, con confirmación que aclara su alcance de proyecto.

## Alternatives Rejected

- **Revertir cualquier estado a `pending` si desaparece el artefacto:** rechazado porque reactivaría el banner tras la transición y pisaría decisiones del usuario.
- **Acotar el apagado al intent con override por intent:** rechazado porque el alcance confirmó configuración solo por proyecto en esta iteración.

## References

- `requirements.md` FR2.2, FR2.5, FR3.2, FR3.3, FR4.4; `domain-design-questions.md` Q6, Q7.

---

## ADR-005: UI Angular en servicio ACL, banner global y vista de Diseño perezosa con renderer Mermaid dedicado

## Status: Accepted

## Date: 2026-12-17

## Context

La UI nueva debe ser Angular 20 con componentes standalone y signals. El banner debe ser global y no intrusivo, la vista de Diseño es una pestaña opcional con carga perezosa y el renderizado de Mermaid como SVG con zoom/pan requiere manejo propio de errores y fallback. La detección de la transición ya existe por SSE/estado del intent en el frontend.

## Decision

Se crean `PreConstructionRemindersService` (estado/ACL con signals, escucha el estado/SSE existente y evalúa la transición a Construction), `PreConstructionBanner` (componente global del shell), `DesignView` (pestaña perezosa «Diseño» en `/design`) y `MermaidRenderer` (render a SVG con zoom/pan y fallback a código fuente). El banner se muestra desde el shell sin bloquear la navegación.

## Consequences

### Positive
- Cada superficie tiene ciclo de vida y pruebas propias; el renderer Mermaid queda reutilizable y aislado del resto de la vista.
- La evaluación de la transición reutiliza el estado/SSE ya existente sin duplicar polling.

### Negative
- Requiere registrar la nueva ruta perezosa y la pestaña en `AppShellComponent` y `app.routes.ts`.

### Neutral
- Accesibilidad por teclado, foco visible y estado no solo por color se aplican a banner y vista.

## Alternatives Rejected

- **Un único componente para banner y vista:** rechazado por acoplar el ciclo global del shell con la ruta perezosa.
- **Reutilizar `DocumentViewerComponent` sin servicio de estado propio:** rechazado porque no cubre el render Mermaid con zoom/pan ni los estados por sección.
- **Una ruta nueva del backend que publique un SSE propio para la transición:** rechazada porque el visor ya anuncia cambios de estado del intent por SSE.

## References

- `requirements.md` FR2.1–FR2.5, FR4.1–FR4.4, NFR2, NFR5; `domain-design-questions.md` Q2, Q3, Q8.

---

## ADR-006: Validación estricta en la API y errores RFC 9457

## Status: Accepted

## Date: 2026-12-17

## Context

La revisión de requisitos señaló que «rechazar o normalizar» deja dos comportamientos distintos y que faltaba cubrir `mode` y `externalUrl`. El equipo exige RFC 9457 para errores de la API y la vista solo debe renderizar `externalUrl` como enlace si es una URL `http`/`https` válida.

## Decision

La API de `PreConstructionRoutes` valida todos los campos de `optionalPreConstructionReminders` (`enabled`, `mode`, `artifact`, `format`, `tool`, `externalUrl` y `status`) y rechaza con `application/problem+json` (RFC 9457) cualquier valor fuera de los permitidos; `mode` debe ser `"optional"`; `externalUrl` debe estar vacío o ser una URL `http`/`https` válida; `status` y `tool` solo admiten los valores permitidos en requisitos. La UI valida de nuevo `externalUrl` antes de renderizar el enlace, por si el dato fue editado fuera de la API.

## Consequences

### Positive
- Un único criterio pass/fail por campo inválido y errores consistentes con el resto del visor.
- La validación de `externalUrl` evita enlaces con esquemas no seguros.

### Negative
- Un valor inválido rechazado obliga al cliente a corregirlo antes de guardar.

### Neutral
- No cambia el contrato de error de las rutas existentes; las rutas nuevas usan `sendProblem`/`sendFailure`.

## Alternatives Rejected

- **Normalizar silenciosamente los valores inválidos a los defaults:** rechazado porque oculta errores de configuración y puede desactivar/activar recordatorios sin intención del usuario.
- **Aceptar cualquier cadena en `externalUrl`:** rechazado por riesgo de enlaces con esquemas inseguros.

## References

- `requirements.md` FR1.4, FR4.2, NFR3, NFR4; `domain-design-questions.md` Q1, Q4.

---

## ADR-007: Aplicabilidad derivada por intent seleccionado y etiqueta «No aplica»

## Status: Accepted

## Date: 2026-12-17

## Context

La revisión R-01 señaló que `status` se guarda una sola vez por proyecto en `ReminderConfiguration`, mientras la detección de artefactos se hace contra el intent seleccionado (`PreConstructionDesign`). Sin una regla explícita, cambiar de intent podría revertir `drafted` a `pending` globalmente o suprimir los recordatorios de otros intents con un `approved`/`skipped` marcado en uno. La persona pidió que, cuando un recordatorio no aplique, se muestre «No aplica».

## Decision

El estado persistido (`status` y `enabled`) sigue siendo de proyecto y nunca se modifica por cambiar de intent seleccionado. Las transiciones automáticas (`pending` → `drafted` y la reversión `drafted` → `pending`) se evalúan únicamente contra el intent seleccionado cuando sus artefactos cambian en disco, nunca al seleccionar otro intent; `approved`, `skipped` y `enabled: false` son de proyecto y no se reinician por intent. Para cada intent seleccionado, el dominio calcula un estado derivado de aplicabilidad: si el recordatorio no aplica (por ejemplo `enabled: false`, `status: skipped`, o `approved` sin artefacto en ese intent), la vista de Diseño muestra explícitamente «No aplica» en su sección sin mutar el estado persistido ni el de otros intents.

## Consequences

### Positive
- Regla determinista para combinar estado de proyecto y artefactos por intent.
- Cambiar de intent no provoca reversiones globales ni suprime recordatorios de otros intents.
- La persona ve «No aplica» en lugar de una sección vacía o engañosa.

### Negative
- El dominio mantiene un cálculo derivado por intent además del estado persistido.

### Neutral
- La regla de transiciones de ADR-004 se mantiene acotada al intent seleccionado.

## Alternatives Rejected

- **Revertir cualquier estado a `pending` al cambiar de intent:** rechazado porque produce reversiones globales y reactiva el banner donde no corresponde.
- **Guardar `status` por intent en esta iteración:** rechazado porque el alcance confirmó configuración solo por proyecto.

## References

- `requirements.md` FR4.3, FR4.4, FR4.5; revisión de dominio R-01.
