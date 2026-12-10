# Code Generation — Diario de etapa

## Interpretations

- 2026-12-10T01:40:41Z — Reanudación de u3-approvals tras un park: el intento en curso ya tenía los 35 pasos del plan construidos, confirmados y con sus casillas marcadas, así que el build se delegó al desarrollador como verificación paso a paso y ejecución de los comandos de la unidad, no como una regeneración. El plan aprobado no se reescribe; el único cambio permitido en él es marcar casillas.
- 2026-12-10T01:40:41Z — La verificación en caliente del Step 34 se repite en esta ejecución con cifras nuevas, medidas con `curl`: el cliente HTTP de PowerShell añade sobrecarga suficiente como para falsear la latencia fría por encima del presupuesto de NFR4.2.

## Deviations

- 2026-12-10T01:40:41Z — No se repiten en esta ejecución el árbol AI-DLC de prueba de la invalidación de caché ni el *preload* del 500 forzado: ambos se midieron en el intento anterior y quedan anotados como tales en `code-summary.md`. El cuerpo RFC 9457 de `sendFailure` lo cubre un escenario BDD en verde.

## Tradeoffs

- 2026-12-10T01:40:41Z — Verificar el build ya construido en lugar de regenerarlo: rehacer los 35 pasos sobre un árbol que ya cumple el plan aprobado sólo añadiría riesgo de regresión sin cambiar el resultado. La verificación se hizo paso a paso contra el workspace y con las dos suites de la unidad en verde.

## Open questions

- 2026-12-10T01:40:41Z — Sigue pendiente la reconciliación de `functional-spec.md` y `frontend-components.md` de U3 con el estado parcial del historial y el control «ver más», y la pestaña «Aprobaciones» del shell de U1 sigue deshabilitada. Ambas cosas son decisiones de la persona, no de esta etapa.
- 2026-12-10T01:40:41Z — El piso de cobertura del 80 % del equipo no se mide en esta etapa (`angular.json` deja `codeCoverage: false` y no hay umbral configurado); lo verifica Build and Test sobre la suite completa del proyecto.
