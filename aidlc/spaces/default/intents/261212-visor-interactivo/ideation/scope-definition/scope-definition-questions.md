# Scope Definition — Preguntas de Clarificación

## Q1. [Producto] ¿Cuál es el alcance mínimo viable (MVP interno) que entrega valor primero?

A. Fase 1: esquema/índice por encabezados, contador de invariantes, filtros rápidos, Vista Previa y Código Fuente (Raw), usando la edición existente.
B. Fase 1 más Diff contra el historial de git.
C. Las cuatro piezas del brief en la primera versión.
D. Not yet defined
X. Other (please specify)

[Answer]:a

## Q2. [Producto] Prioridad MoSCoW: ¿qué capacidades son Must-have? (select all that apply)

A. Esquema/filtros (índice, contador de invariantes, filtros rápidos).
B. Modos de vista: Previa, Raw y Diff.
C. Acciones contextuales (Editar, Preguntar IA, Resumir, Verificar Invariantes).
D. Panel lateral AI-DLC (historial/diff entre etapas, vinculación al intent, acciones IA).
E. Not yet defined
X. Other (please specify)

[Answer]:a

## Q3. [Arquitectura] Dependencias entre capacidades: ¿qué se construye primero por dependencia?

A. Primero el endpoint de historial de git; después el Diff (depende de versiones).
B. Primero el parser Markdown con AST; después esquema/índice y acciones por sección.
C. Primero el panel y la vinculación al intent; después las acciones de IA.
D. Not yet defined
X. Other (please specify)

[Answer]:B

## Q4. [Producto] Secuencia preferida: ¿valor primero, riesgo primero o dependencia primero?

A. Valor primero: lectura/esquema y filtros (lo que más usa el desarrollador), luego Diff y acciones.
B. Riesgo primero: resolver Diff/historial (lo más incierto) al inicio.
C. Dependencia primero: ordenar estrictamente por dependencias técnicas.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q5. [Gestión] Fechas límite: ¿hay alguna capacidad con deadline?

A. Ninguno; sin fechas límite (coherente con viabilidad Q6).
B. Sí, hay un deadline (especifícalo).
C. Not applicable
X. Other (please specify)

[Answer]:A

## Q6. [Producto] Fuera de alcance: además de no multiusuario/tiempo real y no tocar el motor `aidlc`, ¿qué más excluimos?

A. Sin multiusuario/tiempo real; sin persistencia en servidor más allá de escribir el archivo; sin cambios al motor `aidlc`.
B. Además, sin exportación a otros formatos (PDF/Word) ni compartición externa.
C. Además, sin generación autónoma de IA; solo invoca al Asistente existente.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q7. [Producto] Acciones con IA: ¿qué acciones entran en la primera pasada?

A. Todas: Editar, Preguntar IA, Resumir y Verificar Invariantes.
B. Solo Preguntar IA y Resumir.
C. Ninguna en la primera pasada; primero lectura/diff.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: Fase 1 (MVP) = esquema/índice por encabezados, contador de invariantes, filtros rápidos, Vista Previa y Raw, con la edición existente.
- Q2: Must-have = esquema/filtros; el resto (vistas/diff, acciones, panel) son prioridad inferior.
- Q3: por dependencia, primero el parser Markdown con AST; después esquema/índice y acciones por sección.
- Q4: secuencia valor primero: lectura/esquema y filtros, luego Diff y acciones.
- Q5: sin fechas límite.
- Q6: fuera de alcance: sin multiusuario/tiempo real, sin persistencia en servidor más allá de escribir el archivo, sin cambios al motor `aidlc`.
- Q7: cuando entren las acciones de IA, entran las cuatro: Editar, Preguntar IA, Resumir y Verificar Invariantes.

- Looks correct
- Request changes

[Answer]: Looks correct
