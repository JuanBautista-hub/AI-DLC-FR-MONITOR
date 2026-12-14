# Requirements Analysis — Preguntas de Clarificación

## Q1. [Producto] Esquema y filtros: ¿qué se deriva del propio `.md`?

A. Encabezados H1–H6, invariantes `<!-- INVARIANT: ... -->` y tareas `- [ ]` / `- [x]`, calculados del texto cargado.
B. Solo encabezados e invariantes (sin filtro de tareas).
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q2. [Producto] Acciones de IA: ¿qué alcance de contexto y qué verificación?

A. Contexto por bloque/sección; "Preguntar IA" y "Resumir" reutilizan el Asistente existente; "Verificar Invariantes" es local (parseo) con IA opcional.
B. Todo con IA (incluida la verificación de invariantes).
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q3. [Producto] "Comparar Cambios": ¿qué comparaciones y en qué orden?

A. Versiones previas de la misma etapa (historial git) y también entre etapas (Construcción vs Operación).
B. Solo versiones previas de la misma etapa (git).
C. Solo comparación entre etapas distintas.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q4. [Calidad] NFR de rendimiento: ¿qué objetivo medible para abrir y comparar?

A. Abrir un artefacto típico y mostrar el esquema en menos de 2 s; diff de un archivo típico en menos de 3 s.
B. Sin objetivos numéricos; "lo más rápido posible".
C. Not yet defined
X. Other (please specify)

[Answer]:B

## Q5. [Calidad] Accesibilidad y seguridad del render: ¿confirmas?

A. Accesibilidad básica (teclado + contraste 4.5:1) y sanitizar el HTML al adoptar una librería Markdown (no ejecutar HTML del documento).
B. Igual, pero exigir WCAG 2.1 AA completo.
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q6. [Producto] Edición: ¿cómo se guarda y se resuelven conflictos?

A. Guardado por `mtime` + token con conflicto 409; borrador local en memoria que sobrevive al cierre del visor; sin autosave al servidor.
B. Autosave periódico al servidor.
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: esquema/filtros derivados de encabezados H1–H6, invariantes `<!-- INVARIANT -->` y tareas `- [ ]`/`- [x]`.
- Q2: contexto por bloque/sección; Preguntar IA y Resumir reutilizan el Asistente; Verificar Invariantes local (IA opcional).
- Q3: comparación contra versiones previas (git) y entre etapas.
- Q4: sin umbral numérico comprometido ("lo más rápido posible"); línea base medida tras la Fase 1.
- Q5: accesibilidad básica (teclado + contraste 4.5:1) y sanitizar el HTML al adoptar librería Markdown.
- Q6: guardado por `mtime` + token con conflicto 409; borrador local en memoria; sin autosave al servidor.

- Looks correct
- Request changes

[Answer]: Looks correct
