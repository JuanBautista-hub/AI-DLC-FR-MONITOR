# NFR Design — Preguntas (u2-header-context)

Contexto: diseño de los patrones NFR de U2 `u2-header-context` (kind `ui`) a partir de los requisitos ya cerrados en `nfr-requirements/`, `functional-spec.md`, `frontend-components.md` y `contract-summary.md`. La mayoría de patrones están fijados por contrato y por los NFR de U2; estas preguntas cierran las decisiones de diseño que quedan abiertas.

## Q1. [Arquitectura] ¿Cómo medimos el ancho de la ventana para el comportamiento responsive y para las decisiones de accesibilidad/foco?

La especificación exige evaluar el responsive por el ancho de la **ventana flotante** (no por media queries de viewport): chip CPU/RAM compacto y enfocable (`tabindex="0"`, `aria-describedby` al tooltip) sólo en 640–1023 px y no interactivo en ancho amplio (≥1024 px); además el foco al cerrar la alerta `state-load` pasa al chip sólo si es enfocable en 640–1023 px y a `[> Iniciar]` en ancho amplio. Un atributo `tabindex`/`aria-describedby` o la elección de foco no se pueden resolver sólo con CSS.

- A. **Señal única de ancho en TypeScript**: un `ResizeObserver` sobre el contenedor de la ventana flotante mantiene un signal `widthClass` (`compact` 640–1023 px / `wide` ≥1024 px, con 640 px como mínimo) que alimenta tanto las decisiones de plantilla (`tabindex`, `aria-describedby`, foco tras reintento) como las clases de layout/estilos responsive (sin CSS container queries ni media queries de viewport). (Recomendada)
- B. **Mixto**: CSS container queries para los estilos responsive y `ResizeObserver` en TypeScript sólo para los atributos de accesibilidad y la decisión de foco del chip.
- C. **Sólo CSS container queries**: los estilos se adaptan por contenedor y `tabindex`/foco se fijan siempre (se pierde el requisito de no enfocable en ancho amplio).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Señal única de ancho en TypeScript: `ResizeObserver` sobre el contenedor de la ventana flotante que mantiene el signal `widthClass` y alimenta tanto las decisiones de plantilla como las clases de layout/estilos responsive, sin CSS container queries ni media queries de viewport).

## Q2. [Calidad] ¿Añadimos una dependencia de desarrollo para verificación automática de accesibilidad (WCAG 2.1 AA) en U2?

La pila actual no incluye verificadores de accesibilidad automáticos; el equipo verifica accesibilidad con pruebas de componente/aceptación (Karma/Jasmine + specs de aceptación), BDD y revisión manual, y la Q2 = A de NFR Requirements confirmó reutilizar la pila sin dependencias runtime nuevas en U2.

- A. Sin dependencias nuevas (tampoco de desarrollo): verificación WCAG 2.1 AA con pruebas de componente (roles, ARIA, foco, teclado, contraste por tokens), escenarios BDD y revisión manual en local; coherente con Q2 = A de NFR Requirements. (Recomendada)
- B. Añadir un verificador automático (por ejemplo `axe-core`) sólo como `devDependency` y ejecutarlo en los specs de aceptación locales, sin añadirlo a CI.
- C. Añadir verificador automático como `devDependency` y un paso nuevo de CI (implica cambiar `.github/workflows/ci.yml`).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sin dependencias nuevas, tampoco de desarrollo: verificación WCAG 2.1 AA con pruebas de componente, escenarios BDD y revisión manual en local).
