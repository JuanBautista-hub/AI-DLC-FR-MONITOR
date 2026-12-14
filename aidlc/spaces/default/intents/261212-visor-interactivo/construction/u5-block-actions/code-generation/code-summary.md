# Resumen de código — U5: acciones por bloque

## Implementación

- `block-actions.component.ts` y `block-actions.models.ts` ofrecen las acciones de Previa y resuelven el contexto a partir de ruta, revisión y rango. La verificación reutiliza el análisis local y muestra recuentos, líneas y motivos; no requiere red.
- `content-view.component.ts` conecta la selección, el anuncio de estado y la recuperación de foco. `workspace-view.component.ts` comprueba la vigencia de la selección antes de abrir el editor o entregar una instantánea `{ kind, path, blockText }` al consumidor local simulado. No se conectó C4. El anfitrión acepta una selección suministrada por el panel; el cableado de la interfaz del panel para AC4.4.1 queda en U7.
- `editor-panel.component.ts` y `editor-context.models.ts` reutilizan el borrador de U3. Para una fuente idéntica, el editor enfoca la línea seleccionada; para un borrador divergente, enfoca el control y avisa sin reposicionar el cursor ni modificar el borrador. Las cuatro plantillas se insertan en el cursor, conservan el contenido circundante y la versión base y solo se envían al guardar explícitamente. Las pruebas incluyen CRLF y un `baseMtime` almacenado anterior al de la fuente actual.
- Se conservaron los escenarios heredados en `features/workspace-block-actions.feature` y sus pasos. En esta reanudación se modificaron `editor-panel.component.ts` y su prueba, se actualizó la aserción integrada en `content-view.component.spec.ts` y se normalizó el formato de las tres superficies de Previa y workspace que lo requerían. El inventario de archivos de U5, incluidos los del intento anterior, está en `source-manifest.json`.

## Verificación

| Comprobación | Resultado |
|---|---|
| Línea base al retomar, antes de editar | 10 escenarios BDD y 39 pruebas Angular de U5 en verde. |
| Red del editor | 13 de 14 pruebas pasaron; falló el caso divergente porque la apertura llamaba a `setSelectionRange`. El caso CRLF pasó ya con la inserción heredada. |
| Green de U5 | 10 escenarios BDD (120 pasos) y 41 pruebas Angular, incluidas las cuatro plantillas, solo lectura y guardado explícito. |
| Regresión BDD completa | 105 escenarios y 1446 pasos, todos en verde. |
| Angular completo con cobertura | 384 de 384 pruebas, incluidas las regresiones del workspace. `verify:coverage`: 89,50 % de líneas (1679/1876); Karma muestra 89,49 % por truncamiento. |
| Servidor completo con cobertura | 88 de 88 pruebas; 87,81 % de líneas. |
| Teclado y 1024 px | Chrome Headless verificó Escape, restauración de foco, cambio a Raw y foco alcanzable en las acciones con texto largo. En el fixture integrado de 500 líneas, el encabezado se hizo visible desde el índice cargado en 466,2 ms (límite: menos de 3 s). |
| Calidad y trazabilidad | `npm run lint`, `npm run format:check:all` y `sensor-traceability` pasaron. No se cambió el piso del 80 %. |

No se dejaron sin ejecutar pruebas escritas para U5. El recorrido se verificó en Chrome Headless, no en una sesión manual ni con asistencia de IA real. No se ejecutó CI remoto. La regla de apertura sin salto para todo borrador divergente sigue el plan vigente; no se modificaron los documentos de diseño.
