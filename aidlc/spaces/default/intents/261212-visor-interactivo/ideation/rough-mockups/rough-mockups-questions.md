# Rough Mockups — Preguntas de Clarificación

## Q1. [Diseño] Layout principal: ¿confirmas las tres columnas con toolbar superior?

A. Sí, tres columnas (izquierda esquema, centro contenido con pestañas, derecha AI-DLC) + toolbar superior, como el mockup provisto.
B. Dos columnas (el panel derecho se oculta o es un drawer bajo demanda).
C. Panel derecho como drawer/colapsable por defecto.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q2. [Diseño] Flujo principal (happy path): ¿es este?

A. Abrir un artefacto desde un intent → ver esquema/filtros → alternar Previa/Raw/Diff → actuar sobre un bloque → preguntar a la IA. Ese es el flujo principal.
B. Falta un paso (especifícalo).
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q3. [Diseño] Sistema de diseño: ¿reutilizamos el estilo existente?

A. Sí, reutilizar tokens/clases existentes (Tailwind, `btn`, `tag`, FontAwesome); sin sistema de diseño nuevo.
B. Introducir tokens nuevos mínimos.
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q4. [Diseño] Form factors: ¿desktop-first con qué ancho mínimo?

A. Desktop-first local; ancho mínimo ~1024px; no se requiere móvil.
B. Se requiere responsive (tablet/móvil).
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Q5. [Diseño] Accesibilidad: ¿nivel objetivo?

A. WCAG 2.1 AA: navegación por teclado, foco visible, contraste 4.5:1, regiones landmark.
B. Solo lo básico (teclado y contraste).
C. Not applicable
X. Other (please specify)

[Answer]:B

## Q6. [Diseño] Asistente IA flotante: ¿ya existe y se reutiliza?

A. Existe un asistente flotante; se reutiliza y se conecta con las acciones.
B. No existe; hay que diseñarlo/crearlo.
C. Not yet defined
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: layout de tres columnas (esquema izquierda, contenido centro, AI-DLC derecha) con toolbar superior.
- Q2: flujo principal: abrir artefacto → esquema/filtros → Previa/Raw/Diff → actuar en un bloque → preguntar a la IA.
- Q3: reutilizar el estilo existente (Tailwind, `btn`/`tag`, FontAwesome), sin sistema nuevo.
- Q4: desktop-first, ancho mínimo ~1024px, sin móvil.
- Q5: accesibilidad básica (teclado y contraste).
- Q6: el asistente IA flotante ya existe; se reutiliza y se conecta con las acciones.

- Looks correct
- Request changes

[Answer]: Looks correct
