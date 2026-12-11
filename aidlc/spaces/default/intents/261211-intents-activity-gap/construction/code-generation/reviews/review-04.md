## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-11T15:43:31Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261211-intents-activity-gap/inception/requirements-analysis/requirements.md > FR1 y Fuera de alcance | FR1.2 exige omitir fases en Intents y FR1.4 situarlas en Pipeline, contradiciendo la aclaración final de la persona y el código actual, que incrusta el timeline en Intents. El plan, las instrucciones, el resumen y la trazabilidad también describen la solución anterior y no recogen la edición, pantalla completa, zoom, marcadores ni el cierre contextual. Esto deja criterios y evidencia contradictorios para los siguientes cambios. | Actualizar requisitos y criterios con la aclaración final; alinear plan, resumen, instrucciones y trazabilidad con el comportamiento implementado y con las capacidades del visor, incluyendo sus pruebas y límites. | Resolved (reviewer) |
| R-02 | Major | src/app/document/document-viewer/document-viewer.component.ts > close, load y ngOnDestroy | Cerrar el visor o cambiar de etapa o intent destruye el componente sin advertir de un borrador modificado; también cancela la suscripción de guardado aunque la operación del servidor pudiera estar en curso. La prueba de conflicto conserva el borrador, pero no protege estos caminos normales de navegación: se pueden perder cambios sin aviso o dejar incierto si se guardaron. | Definir y aplicar una política explícita para borradores y guardados pendientes al cerrar o cambiar contexto, compatible con el cierre solicitado: por ejemplo conservar el borrador por documento y comunicar el resultado pendiente. Añadir regresiones para cambios sin guardar y guardado en curso. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261211-intents-activity-gap/construction/code-generation/unit-test-instructions.md > Comandos de esta corrección | El comando Angular acotado omite `pipeline` y `document`, aunque contienen la composición, el cierre contextual y el editor. El resumen reconoce que la cobertura completa precede a la corrección y que una regresión posterior estaba pendiente; sus cifras no verifican el estado actual. Las pruebas del visor usan un guardado simulado y no demuestran el recorrido completo de lectura, token y escritura. | Añadir comandos que incluyan las pruebas actuales de Pipeline y Documento y una regresión integrada de lectura y guardado; registrar los resultados y la cobertura del árbol actual cuando se autorice ejecutarlos. | Resolved (reviewer) |
| R-04 | Minor | src/app/document/document-viewer/document-viewer.component.ts > save() (next) y ViewerDataService.clearDraft() | Cuando el visor se cierra con un guardado en curso, `ngOnDestroy` no cancela la suscripción de guardado y el manejador `next` sigue ejecutándose sobre la instancia destruida: como `activePath()` y `draft()` conservan sus últimos valores, el texto enviado se compara consigo mismo y se llama a `data.clearDraft(path)` sin comprobar si el borrador del servicio sigue siendo ese texto. En `pipeline-view.component.ts` y `approvals-view.component.ts` el visor se destruye con `@if`, de modo que si la persona reabre el mismo documento y escribe antes de que llegue la respuesta, ese texto nuevo se registra con `setDraft` y la respuesta del guardado antiguo lo borra: el aviso «Hay cambios sin guardar» sigue visible, pero al cerrar y reabrir el documento el texto ya no está. Contradice FR5.5 (el borrador sin guardar se conserva por documento). | Hacer que el guardado en curso solo limpie el borrador cuando el borrador del servicio siga siendo el texto que envió (comparar el contenido antes de borrar), o ligar el borrador a la operación de guardado; añadir una regresión que cierre el visor con un guardado en vuelo, reabra el documento, escriba y compruebe que ese texto sobrevive a la respuesta del guardado. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261211-intents-activity-gap/construction/code-generation/code-summary.md > Pruebas y resultados | El resumen afirma que `server/files-save.test.js` «cubre el recorrido integrado de lectura y guardado», pero esa prueba solo llama a `saveFile` con solicitudes y respuestas simuladas: no pasa por `routes.handle`, no ejercita `GET /api/file` y ninguna prueba de servidor comprueba la respuesta de lectura (`content`, `mtimeMs`, `editable`) de la que depende el `baseMtime` del guardado. La lectura sí está cubierta a nivel de contrato de cliente en `viewer-data.service.spec.ts`, con `HttpTestingController` y sin servidor real. | Corregir la afirmación del resumen para describir lo que la prueba cubre, o ampliar `server/files-save.test.js` para que lea el documento por `GET /api/file` y guarde con el `mtimeMs` devuelto. | Resolved (reviewer) |

> R-04 Reviewer note: La carrera de borrador durante guardado concurrente se corrigió tanto para éxito como para conflicto 409, según el resumen y las regresiones registradas en revisiones anteriores.

> R-05 Reviewer note: El resumen y las instrucciones distinguen correctamente la cobertura de guardado del servidor de la lectura cubierta por el contrato de cliente; no afirman que `server/files-save.test.js` ejercite `GET /api/file`.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm run test:bdd` | Evidencia comunicada: aprobado | Concuerda con el resumen: 64 escenarios y 630 pasos. No se volvió a ejecutar en esta regeneración. |
| `npm test` | Evidencia comunicada: 264 Angular SUCCESS | Suite completa coherente con el resumen y la traza de los requisitos; no se volvió a ejecutar en esta regeneración. |
| `node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js` | Evidencia comunicada: 7 aprobadas | Consistente con la cobertura de rutas, sincronización y guardado descrita; no se volvió a ejecutar en esta regeneración. |
| Cobertura Angular | 93.35 % de líneas (1039/1113), según evidencia comunicada | Supera el piso de 80 % establecido; los resultados constan también en `code-summary.md`. |
| `npm run lint` | Evidencia comunicada: verde | El alcance queda explícitamente limitado a servidor/scripts JS por decisión humana; no equivale a lint Angular. |
| `npm run format:check` | Evidencia comunicada: verde | Gate acotado aceptado. El global permanece separado y los archivos previos no se imputan a este cambio. |
| `npm run build:app` | Evidencia comunicada: aprobado | Coherente con el resumen; este registra avisos de recursos estáticos que el servidor resuelve. |
| Comparación de requisitos y artefactos | FR1–FR5 coherentes entre requisitos, plan, resumen, instrucciones, trazabilidad y código según las revisiones previas y artefactos actuales | El punto 4 elimina la ambigüedad de comandos. Las decisiones de alcance (formato acotado, ESLint servidor, no cambiar CI, T4 local y CRLF de `package.json` fuera de scripts) están documentadas y no se presentan como cobertura global. |

### Riesgos residuales

- CI no aplica lint ni formato; T4 depende de la ejecución local de los comandos acordados, por decisión humana.
- ESLint solo cubre servidor y scripts JavaScript; el TypeScript Angular no queda sujeto a ESLint.
- `format:check:all` conserva 42 archivos preexistentes sin formato. `package.json` mantiene CRLF y queda fuera de los scripts Prettier por decisión humana.
- El build aprobó con avisos de recursos estáticos (`C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css`), documentados en el resumen.

### Summary

READY: el punto 4 de las instrucciones ahora enumera sin ambigüedad todos los comandos de cierre y los artefactos mantienen coherencia con FR1–FR5 y las decisiones humanas confirmadas. No hay hallazgos abiertos; los riesgos residuales de CI, alcance de ESLint/formato y avisos del build están explícitamente documentados.
