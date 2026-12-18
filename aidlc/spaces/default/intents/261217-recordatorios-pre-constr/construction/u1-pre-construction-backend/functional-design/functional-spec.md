# Especificación funcional — Backend de recordatorios Pre-Construction

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md` y `contract-summary.md`.

## Alcance de U1

U1 implementa `PreConstructionReminders`, `PreConstructionDesign` y `PreConstructionRoutes`: configuración y máquina de estados de proyecto, lectura segura de artefactos por intent, API HTTP JSON protegida y stream SSE dedicado consumido mediante fetch. U2 consume C1/C2 y U3 accede a U1 a través del contrato Angular C3.

## Flujos

### F1 — Cargar el estado para un intent

1. El cliente envía `GET /api/pre-construction/reminders?intent=<slug>` con mismo origen y `x-viewer-token`.
2. La ruta valida el slug contra el espacio activo y carga la configuración del proyecto.
3. Si no existe configuración, el dominio crea y persiste los defaults; una configuración inválida no reemplaza una configuración válida ya guardada.
4. El servicio de diseño lee de forma confinada `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` del intent solicitado.
5. El dominio calcula aplicabilidad y prompts para ese intent y devuelve `RemindersState`; la aplicabilidad no se persiste.
6. Errores de entrada, autorización, intent inexistente, almacenamiento o lectura se devuelven como `application/problem+json` según C1.

### F2 — Actualizar configuración del proyecto

1. El cliente envía `PUT /api/pre-construction/reminders` con los campos mutables de configuración; `status` no se acepta en este cuerpo.
2. La ruta valida mismo origen, token, esquema, enums y URL externa.
3. El dominio aplica la actualización a nivel de proyecto y la persiste bajo `preconstruction.reminders`.
4. La operación no crea ni actualiza archivos de `aidlc/` y no puede mutar `status` por un PUT.
5. Después de una mutación, el cliente puede volver a consultar `GET /reminders?intent=<slug>` para obtener la proyección del intent seleccionado.

**Riesgo aceptado en Contract Design (R-01):** la respuesta C1 del PUT se define como `RemindersState`, pero el contrato no determina el intent de esa respuesta. El cliente debe tratar el PUT como confirmación de escritura y refrescar con el GET que sí requiere `intent`; no usar la aplicabilidad/prompts de la respuesta PUT para cambiar la vista. No se amplía la URL aprobada en este diseño.

### F3 — Continuar a Construction o cambiar estado de un recordatorio

- `POST /reminders/continue` recibe el intent seleccionado y cambia a `skipped` solo los recordatorios habilitados, pendientes y aplicables.
- `POST /reminders/{reminder}/disable` cambia `enabled` a `false` en configuración de proyecto; la UI debe confirmar que el efecto es global al proyecto aunque el texto visible mencione el intent.
- `POST /reminders/{reminder}/approve` recibe el intent y cambia `drafted` a `approved`; `pending` o `skipped` producen conflicto.
- Las acciones son idempotentes para reintentos. Una repetición ya aplicada devuelve el estado actual; transiciones inválidas devuelven 409 con Problem.
- Las operaciones que escriben configuración publican un evento `reminders` en C2 después de persistir correctamente.

### F4 — Sincronizar estado y artefactos por SSE

1. U2 abre `GET /api/pre-construction/events?intent=<slug>` con `fetch`, `Accept: text/event-stream`, mismo origen y `x-viewer-token`.
2. U1 valida la conexión y envía un snapshot actual de recordatorios/aplicabilidad/prompts y un snapshot de artefactos.
3. Al cambiar configuración o los archivos del intent seleccionado, U1 publica el evento correspondiente (`reminders` o `artifacts`) con JSON y un `id` de evento.
4. El stream emite heartbeats como comentarios SSE y no bloquea las rutas HTTP ni la transición del intent.
5. U2 reconecta con backoff y `Last-Event-ID`; el servidor devuelve snapshot vigente al reconectar, sin replay histórico.
6. Un cambio de intent requiere abrir/actualizar la suscripción para ese slug. La selección por sí sola no muta el estado durable.

### F5 — Reflejar aparición o desaparición de artefactos

- Cuando el artefacto correspondiente aparece en disco para el intent seleccionado, `pending` pasa a `drafted`.
- Cuando desaparece, solo `drafted` vuelve a `pending`; `approved`, `skipped` y `enabled=false` no se alteran.
- Los artefactos de otro intent no disparan transiciones globales.
- El servicio de lectura informa existencia y contenido de forma independiente para que un error en uno no oculte el otro.

## Máquina de estados

```mermaid
stateDiagram-v2
    [*] --> pending: default enabled
    pending --> drafted: artefacto aparece en intent seleccionado
    drafted --> pending: artefacto desaparece en intent seleccionado
    drafted --> approved: acción approve
    pending --> skipped: continue, enabled y aplica
    drafted --> skipped: continue, enabled y aplica
    pending --> pending: disable / enabled=false
    drafted --> drafted: disable / enabled=false
    approved --> approved: cambios de artefacto o de intent
    skipped --> skipped: cambios de artefacto o de intent
```

Texto alternativo: el estado nuevo inicia en pending; la aparición del artefacto en el intent consultado lo lleva a drafted; solo drafted puede volver a pending al desaparecer el artefacto o avanzar a approved por acción del usuario; pending/drafted pueden pasar a skipped al continuar. Approved, skipped y enabled=false son estados protegidos frente a cambios de archivos o selección de intent.

El valor `enabled` es una bandera aparte de `status`; `enabled=false` suprime la aplicabilidad y no cambia status. La aplicabilidad `applies | not-applicable` se deriva para cada respuesta de lectura, combinando configuración de proyecto y artefactos del intent.

## Errores y seguridad

| Condición | Respuesta |
|---|---|
| Parámetro/cuerpo/enumeración inválidos | HTTP 400, Problem RFC 9457 |
| Origen o token inválido | HTTP 403, Problem RFC 9457; no entregar datos |
| Intent inexistente o fuera del espacio activo | HTTP 404, Problem RFC 9457 |
| Transición no permitida | HTTP 409, Problem RFC 9457 |
| Fallo de almacén, stream o lectura | HTTP 500 cuando todavía se puede responder; en stream cerrar la conexión y reflejar error de conexión |
| Ruta fuera de la carpeta canónica | Rechazar sin leer contenido externo |

## Decisiones conservadas

- La persistencia SQLite/JSON del visor es solo configuración local de proyecto; el árbol `aidlc/` sigue siendo la fuente de verdad del estado del intent.
- C1/C2 son contratos internos del visor y propiedad de U1; C3 es propiedad de U2.
- Los errores HTTP siguen RFC 9457, los campos nuevos son aditivos y la versión no aparece en la URL en esta iteración.
- El prompt copiado deja `status` en `pending`; copiarlo no significa que el artefacto exista.
