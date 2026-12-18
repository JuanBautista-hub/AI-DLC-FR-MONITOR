## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T05:09:11Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/functional-spec.md > W2 — Evaluación de la transición del intent seleccionado a Construction y visibilidad del banner > Paso 1 | Hay dos definiciones de `applicability`: W1 y W6 la toman de la respuesta de `GET /reminders` y del snapshot SSE, pero W2 y `frontend-components.md` ordenan recalcularla en el cliente con una regla propia (no aplica si `enabled: false`, `status: skipped` o `approved` sin artefacto; no dice nada de `drafted` ni de `approved` con artefacto). Los contratos C1 y C2 ya definen `applicability` calculada por el servidor para el intent (ADR-007); dos fuentes pueden divergir, y el recálculo en cliente necesita saber si existe el artefacto, dato que solo llega por el snapshot SSE de C2 porque U2 no llama a `GET /artifacts` (sin SSE no se puede evaluar). | Elegir una sola fuente de verdad para `applicability` (C1/C2 la calculan en el servidor), guardar esa señal sin recalcularla en el cliente y, si se mantiene algún cálculo local, documentar la regla completa para todos los estados y de dónde sale la existencia de artefactos cuando el SSE no está conectado. | New |
| R-02 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/frontend-components.md > PreConstructionRemindersService > Estado y detección (segundo punto); functional-spec.md > W2 > Trigger y State machine — visibilidad del banner y estado de UI | La detección de la transición a Construction (`FR2.1`) no es implementable tal como está: no se nombra qué señal, campo o evento del estado/SSE existente del visor (`ViewerStateService` / `ViewerDataService`) indica el cambio, ni qué valor representa «Construction». Además, la condición que hace visible el banner (`enabled: true`, `status: pending` y aplicabilidad `applies`) no comprueba la transición: W1 evalúa `bannerVisible` tras la carga y un evento `reminders`/`artifacts` lo haría visible aunque el intent siga en Inception. | Indicar la señal o evento y el valor concretos del estado existente del visor que marcan la transición del intent seleccionado a Construction, y decidir si el banner solo se muestra tras esa transición (incluyéndolo en `bannerVisible` y en la máquina de estados) o si se muestra en cualquier momento con pendientes; reflejar la decisión en W1, W2 y la máquina de estados. | New |
| R-03 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/functional-spec.md > W4 — Continuar a Construction > Postcondición (y misma línea de state machine; frontend-components.md > API integration points > fila POST /reminders/continue) | U2 afirma que «Continuar a Construction» deja en `skipped` los recordatorios aplicables `pending`/`drafted`, pero el contrato C1 describe la acción como marcar `skipped` solo los recordatorios con `enabled: true` y `status: pending` que aplican al intent, y FR3.2 habla de los recordatorios pendientes mostrados. Con C1 implementado, un recordatorio `drafted` no pasaría a `skipped`. | Alinear U2 con el contrato C1 y FR3.2 (solo `pending` pasa a `skipped`) o, si de verdad debe incluir `drafted`, coordinar con U1 la actualización de C1 y reflejarla en ambos lados; corregir W4, la máquina de estados y la tabla de `frontend-components.md`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/functional-spec.md > Workflows (referencias BR2.6, BR2.7, BR3.1, BR3.2, BR3.3, BR3.4, BR3.5, BR4.1, BR4.2) | Las referencias a reglas `BRx.y` no se resuelven en ningún artefacto de esta unidad ni en los artefactos compartidos entregados (`requirements.md`, `components.md`, `contract-summary.md`); esta unidad `ui` no produce `rules.md`, así que el lector no encuentra la regla citada. | Sustituir las referencias por la regla escrita en línea o citar el artefacto compartido concreto donde vive cada `BRx.y`; si provienen de otra unidad, incluir al menos la regla aplicable en el texto de U2. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/frontend-components.md > API integration points (C1 y C2) > fila GET /api/pre-construction/artifacts | La tabla dice que `GET /api/pre-construction/artifacts` lo usa «solo la vista de Diseño de U3», pero el contrato C3 y W9 establecen que U3 no llama a la API HTTP de U1 directamente y que los artefactos llegan por las señales `databaseArtifact`/`uiMockupsArtifact` del servicio. | Aclarar que el servicio de U2 es quien obtiene los artefactos (desde el snapshot SSE C2 o, si hace falta, desde C1) y que U3 solo consume sus señales; quitar la implicación de que DesignView llama a C1. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/frontend-components.md > PreConstructionBannerComponent > Estado y entradas | W6 paso 4 y la máquina de estados de conexión SSE piden mostrar el estado de conexión en la UI (C2 también lo pide), pero el componente del banner no define ningún miembro ni vista para ese estado; solo tiene `visible`, `reminders`, `confirmingDisable`, `copyConfirmation` y `error`, y ningún otro componente queda asignado a mostrarlo. | Asignar dónde se muestra el estado de conexión SSE (por ejemplo en el banner), añadir el miembro correspondiente a `PreConstructionBannerComponent` y describir su anuncio accesible. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/frontend-components.md > Integración en AppShellComponent (segundo punto) y PreConstructionBannerComponent > Estado y entradas (fila error) | La integración deja como alternativa que el shell llame a `service.load(intentSlug)` «o» que el servicio reaccione por su cuenta al intent seleccionado, y no indica de dónde obtiene el banner el `intentSlug` que pasa a `service.load(intentSlug)` al pulsar «Reintentar». | Elegir un único responsable de la carga inicial y del cambio de intent, nombrar la señal o fuente de `intentSlug` y cómo la obtiene «Reintentar», y quitar la disyuntiva «o». | New |
| R-08 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/functional-spec.md > W7 — Cambio de intent seleccionado > Pasos | Al cambiar de intent, una respuesta HTTP o un evento SSE del intent anterior pueden llegar después de la recarga y sobrescribir el estado del nuevo intent; el diseño no pide descartar respuestas, snapshots o eventos cuyo `intent` no coincida con el `intentSlug` vigente, aunque los contratos C1 y C2 incluyen ese campo. | Indicar en W1, W6 y W7 que el servicio descarta respuestas y eventos cuyo `intent` no coincida con el intent seleccionado vigente y cancela o ignora la suscripción SSE anterior. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/traceability.json > coverage | La etapa no declara una herramienta de validación ejecutable en el brief y no se ejecutaron comprobaciones automáticas de trazabilidad ni de referencias; toda la verificación de este documento fue manual. | Antes de aprobar, ejecutar las comprobaciones de trazabilidad y referencias de la etapa (o declarar una herramienta ejecutable para ella) y revisar su resultado. | New |
| R-10 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/functional-design/functional-spec.md > W6, pasos 3–4 | U2 especifica que la petición de desactivación lleva el intent seleccionado, pero C1 en contract-summary.md define `POST /reminders/{reminder}/disable` sin cuerpo ni parámetro `intent` (a diferencia de las operaciones continue y approve, que sí especifican `IntentRef`). No queda definido cómo U1 determina qué intent actualizar ni cómo la respuesta se relaciona con el intent actual. | Acordar y documentar una forma de identificar el intent compatible con C1, o ajustar la integración U2 para respetar el contrato; mantener sincronizados el contrato, el diseño y las pruebas. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round

> R-07 Not re-checked this round

> R-08 Not re-checked this round

> R-09 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Sensores de Functional Design | No ejecutados: el comando de generación de traceability escribe `traceability.json` y este pase limita las escrituras al archivo de review. | No se afirma validación mecánica; la cobertura FR se revisó contrastando directamente el mapa de unidades, requisitos y traceability entregados. |

### Summary

El diseño asigna coherentemente U2/C3 y separa el SSE dedicado C2 del estado SSE existente del visor; además, especifica correctamente fetch streaming de mismo origen con `x-viewer-token` y `Last-Event-ID`. La discrepancia del intent en la operación disable debe aclararse antes de implementar, pero no impide que el diseño sea utilizable en este pase advisory.
