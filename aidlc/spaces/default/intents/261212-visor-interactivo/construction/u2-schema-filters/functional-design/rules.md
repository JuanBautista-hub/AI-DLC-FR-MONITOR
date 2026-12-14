# Reglas de negocio — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Reglas locales de conteo, validación y resaltado.
> Fuentes: `stories.md` (US1.2, US1.3, US3.3), `requirements.md` (FR1.2–FR1.4, FR3.3), `components.md`.

```yaml
rules:
  - id: BR1.2
    statement: El contador muestra el total de candidatas INVARIANT delimitadas en el contenido analizado, incluidas las inválidas.
    category: calculation
    applies_to: ArtifactAnalysis.invariantCount
    trigger: Se analiza o cambia el contenido Markdown abierto.
    logic: IF se encuentra cada inicio `<!--` seguido de INVARIANT fuera de un bloque cercado de código THEN se añade una entrada Invariant y se incrementa el total una vez por inicio; un cierre ausente no elimina la candidata.
    violation_behaviour: El conteo no puede ser negativo; si no hay marcas, se muestra 0.
    source: FR1.2, FR1.4, AC1.2.1

  - id: BR1.3
    statement: El filtro de tareas pendientes resalta solo tareas sin marcar.
    category: policy
    applies_to: TaskItem
    trigger: El usuario activa el filtro de tareas pendientes.
    logic: IF TaskItem.checked=false THEN la línea se incluye en el conjunto candidato del filtro; IF checked=true THEN no se resalta.
    violation_behaviour: Un ítem no reconocido como tarea no se resalta ni cambia el contenido fuente.
    source: FR1.3, AC1.3.1

  - id: BR1.4
    statement: El filtro de invariantes resalta las líneas de marcas INVARIANT válidas o inválidas.
    category: policy
    applies_to: Invariant
    trigger: El usuario activa el filtro de invariantes.
    logic: IF existe una marca candidata INVARIANT en una línea THEN dicha línea se incluye en el conjunto candidato del filtro.
    violation_behaviour: Una marca inválida permanece visible para su corrección; el filtro nunca la descarta silenciosamente.
    source: FR1.3, FR1.4, AC1.3.2

  - id: BR1.5
    statement: Los filtros activos se combinan por intersección de líneas fuente y comunican explícitamente un resultado vacío.
    category: policy
    applies_to: FilterSelection
    trigger: Cambia el estado de uno o ambos filtros.
    logic: IF ambos filtros están activos THEN se intersectan los conjuntos de números de línea de tareas pendientes e invariantes; IF solo uno está activo THEN se usa su conjunto de líneas; IF el conjunto final está vacío con filtros activos THEN se muestra el estado vacío.
    violation_behaviour: Los filtros pueden apagarse de forma independiente; el documento fuente no se modifica.
    source: FR1.3, AC1.3.3

  - id: BR3.3
    statement: Una marca INVARIANT es válida únicamente si es un comentario HTML de una línea con texto no vacío y cierre correcto.
    category: validation
    applies_to: Invariant
    trigger: Se solicita validación local o se analiza contenido para el contador/filtro.
    logic: >
      Escanear líneas 1-based tras normalizar CRLF y omitir bloques cercados de código.
      Cada inicio `<!--` seguido opcionalmente de espacios y la palabra INVARIANT crea
      una candidata, incluso si falta `:` o `-->`. Para cada inicio, el fin es el primer
      `-->` posterior antes del siguiente inicio; si no aparece, consumir hasta la línea
      anterior al siguiente inicio o hasta EOF. La candidata es válida solo si la línea
      completa, salvo espacios exteriores, coincide con `<!-- INVARIANT: <texto no
      vacío> -->`, y su cierre está en esa misma línea. Si aparecen varias marcas en
      una línea, cada inicio es una candidata y todas son inválidas porque la línea
      completa no contiene una única marca aislada. La línea para contador/filtro es
      siempre la de inicio; `endLine` delimita el tramo diagnosticado.
    violation_behaviour: >
      Marcas vacías, multilínea, con separador ausente, sin cierre o repetidas se
      reportan como inválidas en la línea inicial y con endLine/motivo. Una nueva
      apertura antes del cierre delimita la candidata anterior justo antes de la nueva;
      ambas se conservan como candidatas independientes. No se invoca IA ni se altera
      el documento.
    source: FR3.3, AC3.3.1, AC3.3.2
```

## Resumen de reglas

| Regla | Resultado |
|-------|-----------|
| BR1.2 | Total de marcas candidatas, válidas e inválidas; cero se presenta como `0`. |
| BR1.3 | Se resaltan tareas sin marcar. |
| BR1.4 | Se resaltan las marcas INVARIANT, incluidas las inválidas. |
| BR1.5 | Los filtros simultáneos usan AND; sin coincidencias se muestra estado vacío. |
| BR3.3 | Valida formato de una línea, texto no vacío y delimitadores cerrados. |

## Ejemplos deterministas de extracción

| Markdown | Candidatas | Resultado |
|----------|------------|-----------|
| `<!-- INVARIANT: conservar el total -->` en línea 4 | 1 | válida, `line=4`, `endLine=4` |
| `<!-- INVARIANT: -->` en línea 7 | 1 | inválida, `line=7`, motivo: texto vacío |
| Inicio en línea 2 y cierre en línea 3 | 1 | inválida, `line=2`, `endLine=3`, motivo: multilínea |
| `<!-- INVARIANT: falta cierre` en línea 9 hasta EOF | 1 | inválida, `line=9`, `endLine` es la última línea, motivo: cierre ausente |
| Dos aperturas en la misma línea, ambas cerradas | 2 | ambas inválidas: la línea no contiene una única marca aislada |
| Una marca dentro de un bloque cercado | 0 | ignorada como ejemplo de código |
