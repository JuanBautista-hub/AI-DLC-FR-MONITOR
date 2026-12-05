# Refined Mockups — Preguntas de diseño

Diseño de la mejora de observabilidad del visor (US1.1–US5.1). No hay rough mockups (ideación omitida), así que partimos de las historias y los requisitos. Ajusta cada `[Answer]:`.

## Q1. [Design] ¿Cómo representamos las historias en la UI?

El visor es una SPA vanilla sobre el `public/index.html` actual. ¿Cómo encaramos el layout?
A. Aprovechar la UI actual y ajustar las vistas existentes (intents, pipeline, aprobaciones), sin rediseño.
B. Reorganizar en un panel unificado de "estado del flujo".
C. Other (please specify)

[Answer]:C, USAR ANGULAR O OTRO FRAMEWORK USAR COMPONENTES

## Q2. [Design] ¿Qué patrones de interacción usamos?

A. Navegación por pestañas/paneles con detalle en panel; sin modales para contenido grande.
B. Modales para el detalle de aprobaciones.
C. Other (please specify)

[Answer]:A

## Q3. [Design] ¿Qué estados cubre cada vista tocada?

A. Los cinco estados: vacío, carga, éxito, error y parcial.
B. Solo vacío y error, además del éxito.
C. Other (please specify)

[Answer]:A

## Q4. [Design] ¿Nos alineamos con el sistema de diseño actual?

A. Reutilizar tokens y clases Tailwind existentes (`web/tailwind.css`), sin nuevos componentes visuales.
B. Introducir componentes nuevos según necesidad.
C. Other (please specify)

[Answer]:B

## Q5. [Design] ¿Qué nivel de accesibilidad aplicamos?

A. WCAG 2.1 AA (contraste, teclado, ARIA, foco visible).
B. Solo lo esencial: teclado y contraste.
C. Other (please specify)

[Answer]:B

## Q6. [Design] ¿Qué enfoque responsive?

La herramienta se ejecuta en local, en un navegador de escritorio.
A. Desktop-first: layout usable ≥1024px; móvil fuera de alcance.
B. Responsive mobile-first con breakpoints en 768px y 1024px.
C. Other (please specify)

[Answer]:A

## Q7. [Design] Aclaración: framework de componentes frente al stack actual

Tu Q1 = C dice "usar Angular u otro framework con componentes", pero los requisitos fijan "sin bundler" y "migración a otro stack o lenguaje fuera de alcance", y la práctica del equipo dice "UI: JavaScript clásico sin framework ni bundler". ¿Qué hacemos?

A. Mantener la UI vanilla sin framework; "componentes" = componentes dentro del JS clásico actual (sin Angular ni bundler).
B. Cambiar el alcance: introducir un framework de componentes en el frontend y actualizar requisitos y prácticas del equipo.
C. Usar Angular específicamente (actualizando requisitos y prácticas).
X. Other (please specify)

[Answer]: 3

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
