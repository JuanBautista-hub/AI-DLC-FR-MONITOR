# Resultados de compilación y pruebas

Ejecución final del 17 de diciembre de 2026 en Windows:

| Comprobación | Resultado |
|---|---|
| Angular, Chrome Headless, suite completa con cobertura | 524/524; líneas 89,83 %; salida 0 |
| Servidor, suite completa con cobertura | 114/114; líneas 89,70 %; salida 0 |
| `npx cucumber-js` | 168 escenarios, 2446 pasos; todos pasan |
| `npm run build:app`, `build:css`, `build:server` | Salida 0; Angular advierte NG8102 existente |
| `npm run lint` | Salida 0 |
| `npm run format:check` | Salida 0 |

Una primera ejecución de Angular coincidió en paralelo con otras tareas de Angular y Karma no llegó a cargar los specs (`Executed 0 of 0`). La repetición aislada de la suite completa pasó 524/524; no se modificó configuración ni umbrales.

La verificación real con Playwright MCP en Chromium sobre un servidor propio en `127.0.0.1:5610`, sin cambiar el proyecto seleccionado de la instancia 5600, comprobó teclado, foco, geometría, desbordamiento y desplazamiento. Las pruebas BDD de interfaz usan un spec de aceptación dedicado por escenario, ejecutado con Karma/ChromeHeadless; el escenario de desplazamiento usa el perfil de escritorio y exige la marca `FR9 escritorio:`.

FR9 queda verificado con el criterio absoluto sustituto aprobado explícitamente por la persona el 17 de diciembre de 2026 y documentado en `code-generation/referencia-visual.md`: no existía una referencia histórica equivalente, y el criterio aprobado fija panel en y ≤ 133 px, franja ≤ 40 px, área visible ≥ 480 px, desplazamiento de página y documento hasta el final y teclado/foco. La medición real en Chromium dio y=133, franja 38 px, área visible 486 px y cumplimiento del desplazamiento y foco.

## Loop-Back Log

### Loop-back 1 — 2026-12-17T18:10:00Z

- **Diagnosis:** `format:check` falla en 20 archivos; la recuperación de borradores ante cambio externo, la comparación histórica de FR9 y la verificación integral de teclado/NFR1 permanecen pendientes o parciales.
- **Root-cause stage:** code-generation.
- **Planned fix:** formatear los archivos señalados por Prettier sin cambiar comportamiento; revisar y documentar las brechas de protección de borradores y añadir comprobaciones de accesibilidad e interacción específicas; obtener referencia anterior o documentar honestamente la imposibilidad y pedir criterio a la persona.
- **Estimated impact:** ejecución y revisión de formato rápida, riesgo de ruido en trabajo ajeno; esfuerzo de revisión y documentación moderado, sin coste económico ni infraestructura.
- **Human decision:** Retry with fix.

### Resultado tras loop-back 1

- Se formatearon los 20 archivos reportados y los archivos nuevos; `format:check` pasa.
- Se añadió copia local durable del borrador, limpieza atómica al cambiar de proyecto, protección frente a respuestas asíncronas obsoletas, etiqueta histórica en el resumen minimizado y detalle desplazable.
- Se dividieron los escenarios de interfaz en specs de aceptación dedicados y se verificaron teclado, foco, geometría y desplazamiento con Playwright MCP en Chromium real.
- Queda pendiente decidir el criterio de FR9 y actualizar su trazabilidad.

### Loop-back 2 — 2026-12-17T19:05:00Z

- **Diagnosis:** FR9 permanece `Unverified` porque no existe una referencia histórica equivalente; el criterio absoluto propuesto está pendiente de decisión humana.
- **Root-cause stage:** code-generation (evidencia y trazabilidad de FR9).
- **Planned fix:** adoptar el criterio absoluto propuesto en `referencia-visual.md` como sustituto verificable aprobado por la persona, actualizar plan, resumen y `traceability.json` con la evidencia ya medida y volver a ejecutar la verificación de trazabilidad.
- **Estimated impact:** bajo esfuerzo documental, sin coste económico ni infraestructura; riesgo bajo.
- **Human decision:** Retry with fix (aprobación explícita del criterio absoluto como sustituto de la comparación histórica).
