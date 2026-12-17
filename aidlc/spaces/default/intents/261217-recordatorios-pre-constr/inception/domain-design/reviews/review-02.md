## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-17T21:31:44Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/inception/domain-design/components.md > componente PreConstructionReminders y entidad ReminderConfiguration (y ADR-004 en decisions.md) | El estado `status` se guarda una sola vez por proyecto en `ReminderConfiguration`, pero la detección de `drafted`/`pending` se hace contra los artefactos del intent seleccionado (`PreConstructionDesign`). El diseño no dice qué intent manda sobre el estado ni qué ocurre al cambiar de intent seleccionado: si el intent nuevo no tiene `database-schema.md`, la desaparición del artefacto revertiría `drafted` a `pending` de forma global, y un `approved`/`skipped` marcado en un intent suprime los recordatorios de los demás sin que ninguna regla lo declare. | Definir en las reglas de dominio y en un ADR cómo se combinan el estado por proyecto con los artefactos de cada intent seleccionado: qué intent determina las transiciones automáticas, si `approved`/`skipped` son de proyecto o se reinician por intent, y qué pasa al cambiar el intent seleccionado o al evaluarse la existencia del artefacto. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/inception/domain-design/components.md > Entity Ownership > fila ReminderConfiguration | La forma de `ReminderConfiguration` solo enumera `scope`, `database` y `uiMockups`; no aparece ninguno de los campos que exigen FR1.1 y FR1.2 (`enabled`, `mode`, `artifact`, `format`, `tool`, `externalUrl`, `status`), así que el catálogo no dice a un implementador dónde viven ni cómo se agrupan. | Añadir en la ficha de `ReminderConfiguration` los nombres de los atributos de cada recordatorio (o un sub-modelo por recordatorio) con `status`, `enabled`, `tool` y `externalUrl`, sin llegar a tipos ni validaciones. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/inception/domain-design/decisions.md > ADR-002 (persistencia) | El ADR-002 confirma el almacén (`server/infra/db.ts`, `data/viewer.db` o `data/viewer.json`) pero no fija la clave de configuración de proyecto, y la reactivación de recordatorios se deriva a configuración local o API documentada; sin nombre de clave, dos implementadores podrían elegir claves distintas y la vía de reactivación quedaría indefinida. | Indicar en ADR-002 la clave exacta del almacén para `optionalPreConstructionReminders` y el formato mínimo del valor guardado, o declararlo explícitamente para Functional Design con el nombre fijado. | Resolved (reviewer) |

> R-01 Reviewer note: ADR-007, el comportamiento de `PreConstructionReminders` y FR4.5 ya definen la combinación: `status`/`enabled` son de proyecto y no cambian al seleccionar otro intent; las transiciones automáticas solo se evalúan contra el intent seleccionado cuando sus artefactos cambian en disco; `approved`/`skipped`/`enabled: false` son de proyecto y no se reinician; y se añade el estado derivado «No aplica» por intent sin mutar el estado persistido.

> R-02 Reviewer note: `ReminderConfiguration` enumera ahora `scope`, `database.{enabled, mode, artifact, format, status}` y `uiMockups.{enabled, mode, tool, artifact, externalUrl, status}` tanto en el catálogo YAML como en Entity Ownership.

> R-03 Reviewer note: ADR-002 fija la clave exacta `preconstruction.reminders` y el formato mínimo del valor guardado (`{ database: {...}, uiMockups: {...} }`) en `server/infra/db.ts` (`data/viewer.db` o `data/viewer.json`).

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (ninguna) | No declaradas | La definición de la etapa no declara herramientas de validación; se revisó manualmente la simetría `depends_on`/`dependents`, la aciclicidad del grafo, la propiedad única de entidades y las referencias cruzadas, sin incidencias. |

### Summary

Las tres observaciones abiertas quedaron resueltas: la regla de estado por proyecto frente a artefactos del intent seleccionado está declarada en ADR-007 y en el dominio, con el estado derivado «No aplica» alineado con FR4.5; el catálogo de entidades es completo y la persistencia tiene clave y formato fijados. El diseño es implementable tal como está.
