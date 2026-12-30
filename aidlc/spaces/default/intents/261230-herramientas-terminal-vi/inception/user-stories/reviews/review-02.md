## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-12-30T15:31:57Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > US7.2 — Menú de ventana [⋮] con acciones consistentes > Criterios de aceptación | Las acciones "Limpiar terminal" y "Copiar selección" del menú de ventana no tienen criterio de aceptación de comportamiento: AC7.2.1 solo verifica que aparezcan en el menú, AC7.2.3 solo cubre el caso de Copiar selección sin selección, y ningún criterio dice qué hace Limpiar terminal (si limpia solo la vista o también el scrollback, si mantiene la sesión activa) ni el caso feliz de Copiar selección (copiar el texto seleccionado y su confirmación). La historia declara INVEST "Testable", pero QA no puede comprobar dos de las cuatro acciones de Menú de ventana, que es Must Have. | Añadir criterios de aceptación para el caso feliz de Limpiar terminal (con el alcance exacto del borrado y la sesión PTY intacta) y el caso feliz de Copiar selección (texto seleccionado al portapapeles con confirmación), más el caso de fallo si el portapapeles no está disponible. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/traceability.json > coverage | La trazabilidad no es fiel a las citas de las historias: NFR2 apunta a US3.3, pero ningún criterio de US3.3 cita NFR2; a la vez, las listas de destino de NFR3 omiten US5.1, US5.2, US5.3 y US7.4, y las de NFR4 omiten US2.1, US3.2, US3.3, US4.2, US5.2, US5.3, US6.1, US7.2 y US7.4, cuyos criterios sí los citan. Además, la cláusula de NFR2 sobre mantener las protecciones de origen/token y las cláusulas de NFR1 sobre el piso de 80 % de cobertura y lint/formato en CI no tienen ningún criterio de aceptación asociado. | Alinear los destinos de `traceability.json` con los FR/NFR que cada criterio cita (añadir las historias omitidas y quitar US3.3 de NFR2 o añadir un criterio que cubra NFR2), y cubrir o declarar explícitamente diferidas las cláusulas de NFR1/NFR2 hoy sin criterio. | Unresolved |
| R-03 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > US6.2 — Historial reciente de comandos en `localStorage` con degradación > AC6.2.1 | El límite del historial se enuncia como "por ejemplo últimos 10–20", que no es un valor pass/fail comprobable; AC6.2.2 habla de "el límite" sin que exista un número fijo. | Fijar el límite en un valor concreto (por ejemplo 10 o 20) o indicar que es configurable con un valor por defecto definido, y usarlo en AC6.2.1 y AC6.2.2. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > US3.2 — Contexto AI-DLC y chips de Gate en el header > Criterios de aceptación | US3.2 cubre el caso sin Gates pendientes (AC3.2.4), pero no define qué muestra el header cuando no hay intent activo o el estado/contexto AI-DLC no se puede leer, pese a que NFR4 exige estados vacío/error/parcial para la ventana y el contexto depende de `aidlc-state.md` (supuesto declarado). | Añadir un criterio de borde para el caso sin intent activo o contexto no disponible que indique el texto/estado de reserva del header y que la ventana sigue operativa. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > US7.1 — Header y estructura de ventana consistentes > AC7.1.1 | Los controles `[-]` y `[#]` solo se nombran por símbolo en el header y ninguna historia ni criterio define su comportamiento (minimizar, maximizar u otra acción); AC7.1.2 menciona "se redimensiona o minimiza" sin enlazarlo a un control concreto. | Indicar en un criterio de aceptación qué acción realiza cada control `[-]` y `[#]` y qué efecto visible produce. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > Resumen > Prioridad y US7.1–US7.5 | US7.1–US7.5 (consistencia de ventana/menús y PiP) figuran como Must Have, pero la tabla MoSCoW del alcance aprobado (`scope-document.md`, SC-01–SC-08) no incluye esa capacidad y las restricciones de `requirements.md` repiten el reparto Must/Should sin mencionarla; la prioridad queda sin fuente. | Alinear la prioridad de US7.1–US7.5 con `scope-document.md` o registrar la justificación explícita de tratarlas como Must Have, para que Delivery Planning fije la frontera MVP sobre una base trazable. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md > Criterios de aceptación (NFR2, NFR3 y NFR4) | Quedan cláusulas medibles de los NFR sin ningún criterio de aceptación: contraste 4.5:1 en texto y 3:1 en componentes y "foco visible" (NFR3), estado "cargando" de la ventana (NFR4) y "no se exponen secretos" (NFR2). QA no puede verificar esas cláusulas a partir de las historias. | Añadir criterios de aceptación comprobables para esas cláusulas o declarar explícitamente en qué etapa se cubren. | New |

> R-01 Reviewer note: US7.2 añade AC7.2.4 (Limpiar terminal borra vista y scrollback con la sesión PTY intacta), AC7.2.5 (Copiar selección con confirmación `aria-live`) y AC7.2.6 (fallo de `navigator.clipboard`).

> R-02 Reviewer note: Alineados los destinos de NFR2/NFR3/NFR4 y cubiertas las cláusulas de NFR1/NFR2 con AC8.1.4 y AC1.1.6, pero `FR1.3` sigue con destino `US1.1, US1.2` mientras que AC2.1.4 (US2.1) cita FR1.3.

> R-03 Reviewer note: US6.2 fija el límite en 20 comandos en AC6.2.1 y AC6.2.2.

> R-04 Reviewer note: US3.2 añade AC3.2.5 con los textos de reserva "Sin intent activo" / "Contexto no disponible" y la ventana operativa.

> R-05 Reviewer note: US7.1 añade AC7.1.3 (`[-]` minimiza conservando la sesión PTY) y AC7.1.4 (`[#]` maximiza o restaura).

### Summary

Las historias están maduras: los hallazgos previos sustantivos quedaron resueltos (R-01, R-03, R-04 y R-05 corregidos; de R-02 solo resta que `FR1.3` omita `US2.1` en `traceability.json`) y no hay ningún hallazgo Critical ni Major. Los dos hallazgos nuevos son Menores (prioridad Must Have de FR7 sin respaldo en el alcance aprobado y cláusulas NFR2/NFR3/NFR4 sin criterio) y no bloquean la aprobación.
